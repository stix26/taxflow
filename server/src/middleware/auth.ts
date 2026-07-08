import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';
import { db } from '../models/database';

export interface AuthRequest extends Request {
  userId?: string;
  orgId?: string;
  role?: string;
  apiKeyId?: string;
}

export async function generateTokens(userId: string): Promise<{ accessToken: string; refreshToken: string; refreshTokenId: string }> {
  const orgRow = await db.get('SELECT org_id FROM organization_members WHERE user_id = ?', [userId]);
  const payload: Record<string, string> = { userId };
  if (orgRow?.org_id) payload.org_id = orgRow.org_id;
  const accessToken = jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.accessExpiry } as jwt.SignOptions);
  const refreshTokenId = uuidv4();
  const refreshToken = `${refreshTokenId}.${crypto.randomBytes(32).toString('hex')}`;
  return { accessToken, refreshToken, refreshTokenId };
}

export function generateToken(userId: string): string {
  return jwt.sign({ userId }, config.jwt.secret, { expiresIn: config.jwt.accessExpiry } as jwt.SignOptions);
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
      req.userId = decoded.userId;
      next();
      return;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        res.status(401).json({ error: 'Token expired' });
        return;
      }
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
  }

  const apiKey = req.headers['x-api-key'] as string;
  if (apiKey) {
    verifyApiKey(req, res, next, apiKey);
    return;
  }

  res.status(401).json({ error: 'Authorization required' });
}

async function verifyApiKey(req: AuthRequest, res: Response, next: NextFunction, key: string): Promise<void> {
  try {
    const keyHash = crypto.createHash('sha256').update(key).digest('hex');
    const result = await db.get(
      `SELECT ak.*, om.role, om.org_id FROM api_keys ak 
       LEFT JOIN organization_members om ON om.user_id = ak.user_id AND om.org_id = ak.org_id 
       WHERE ak.key_hash = ? AND (ak.expires_at IS NULL OR ak.expires_at > datetime('now'))`,
      [keyHash]
    );

    if (!result) {
      res.status(401).json({ error: 'Invalid API key' });
      return;
    }

    req.userId = result.user_id;
    req.orgId = result.org_id;
    req.role = result.role || 'member';
    req.apiKeyId = result.id;

    await db.run('UPDATE api_keys SET last_used_at = datetime(\'now\') WHERE id = ?', [result.id]);
    next();
  } catch (err) {
    console.error('API key auth error:', err);
    res.status(500).json({ error: 'Authentication error' });
  }
}
