import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { Pool } from 'pg';
import { config } from '../config';
import { db } from '../models/database';
import { generateTokens, generateToken, AuthRequest, authMiddleware } from '../middleware/auth';

const pgPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'taxflow',
  user: process.env.DB_USER || 'taxflow',
  password: process.env.DB_PASSWORD || 'taxflow',
});

const router = Router();

const registerSchema = z.object({
  email: z.string().email().max(255).transform(s => s.trim().toLowerCase()),
  password: z.string().min(8).max(128).regex(/[A-Za-z]/).regex(/[0-9]/),
  fullName: z.string().min(1).max(100).transform(s => s.trim().replace(/<[^>]*>/g, '')),
});

const loginSchema = z.object({
  email: z.string().email().max(255).transform(s => s.trim().toLowerCase()),
  password: z.string().min(1).max(128),
});

router.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password, fullName } = registerSchema.parse(req.body);

    const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const salt = bcrypt.genSaltSync(12);
    const passwordHash = bcrypt.hashSync(password, salt);
    const userId = uuidv4();

    await db.run(
      'INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)',
      [userId, email, passwordHash, fullName]
    );

    if (config.env !== 'test') {
      const orgId = uuidv4();
      await db.run(
        'INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)',
        [orgId, `${fullName}'s Organization`, `org-${userId.slice(0, 8)}`]
      );
      await db.run(
        'INSERT INTO organization_members (id, org_id, user_id, role) VALUES (?, ?, ?, ?)',
        [uuidv4(), orgId, userId, 'owner']
      );
      try {
        await pgPool.query(
          'INSERT INTO organizations (id, name, slug) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
          [orgId, `${fullName}'s Organization`, `org-${userId.slice(0, 8)}`]
        );
      } catch (_) { /* engine handles org fallback */ }
    }

    const profileId = uuidv4();
    await db.run(
      `INSERT INTO tax_profiles (id, user_id, filing_status, annual_income, standard_deduction)
       VALUES (?, ?, 'single', 0, 15000)`,
      [profileId, userId]
    );

    const { accessToken, refreshToken, refreshTokenId } = await generateTokens(userId);

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await db.run(
      'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)',
      [refreshTokenId, userId, tokenHash, expiresAt]
    );

    res.status(201).json({
      message: 'Account created successfully',
      accessToken,
      refreshToken,
      user: { id: userId, email, fullName },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await db.get(
      'SELECT id, email, password_hash, full_name FROM users WHERE email = ?',
      [email]
    ) as any;

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const { accessToken, refreshToken, refreshTokenId } = await generateTokens(user.id);

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await db.run(
      'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)',
      [refreshTokenId, user.id, tokenHash, expiresAt]
    );

    const sessionId = uuidv4();
    await db.run(
      `INSERT INTO sessions (id, user_id, refresh_token_hash, device_info, ip_address, expires_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [sessionId, user.id, tokenHash, req.headers['user-agent'] || 'Unknown', req.ip || '', expiresAt]
    );

    res.json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      expiresIn: 86400,
      user: { id: user.id, email: user.email, fullName: user.full_name },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/refresh', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token required' });
      return;
    }

    const [tokenId, tokenSecret] = refreshToken.split('.');
    if (!tokenId || !tokenSecret) {
      res.status(400).json({ error: 'Invalid refresh token' });
      return;
    }

    const tokenHash = crypto.createHash('sha256').update(`${tokenId}.${tokenSecret}`).digest('hex');
    const stored = await db.get(
      'SELECT * FROM refresh_tokens WHERE id = ? AND revoked = 0 AND expires_at > datetime(\'now\')',
      [tokenId]
    ) as any;

    if (!stored) {
      res.status(401).json({ error: 'Invalid or expired refresh token' });
      return;
    }

    if (stored.token_hash !== tokenHash) {
      res.status(401).json({ error: 'Invalid refresh token' });
      return;
    }

    await db.run('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?', [tokenId]);

    const { accessToken, refreshToken: newRefreshToken, refreshTokenId } = await generateTokens(stored.user_id);
    const newHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await db.run(
      'INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)',
      [refreshTokenId, stored.user_id, newHash, expiresAt]
    );

    res.json({
      accessToken: accessToken,
      refreshToken: newRefreshToken,
      expiresIn: 86400,
    });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/logout', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      const [tokenId] = refreshToken.split('.');
      if (tokenId) {
        await db.run('UPDATE refresh_tokens SET revoked = 1 WHERE id = ?', [tokenId]);
      }
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await db.get(
      'SELECT id, email, full_name, totp_enabled, created_at FROM users WHERE id = ?',
      [req.userId]
    ) as any;

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const orgs = await db.query(
      `SELECT o.id, o.name, o.slug, o.plan, om.role
       FROM organizations o
       JOIN organization_members om ON om.org_id = o.id
       WHERE om.user_id = ?
       ORDER BY om.joined_at`,
      [req.userId]
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        totpEnabled: !!user.totp_enabled,
        createdAt: user.created_at,
        organizations: orgs,
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
