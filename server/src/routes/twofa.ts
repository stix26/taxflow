import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/setup', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const secret = speakeasy.generateSecret({ name: 'TaxFlow', length: 20 });

    await db.run('UPDATE users SET totp_secret = ? WHERE id = ?', [secret.base32, req.userId]);

    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url || '');

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/verify', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { token } = req.body;
    if (!token) {
      res.status(400).json({ error: 'Verification token required' });
      return;
    }

    const user = await db.get('SELECT totp_secret, totp_enabled FROM users WHERE id = ?', [req.userId]) as any;
    if (!user || !user.totp_secret) {
      res.status(400).json({ error: '2FA not set up. Generate a secret first.' });
      return;
    }

    if (user.totp_enabled) {
      res.status(400).json({ error: '2FA is already enabled' });
      return;
    }

    const verified = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!verified) {
      res.status(400).json({ error: 'Invalid token. Try again.' });
      return;
    }

    await db.run('UPDATE users SET totp_enabled = 1 WHERE id = ?', [req.userId]);

    res.json({ message: '2FA enabled successfully' });
  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/validate', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { token } = req.body;
    if (!token) {
      res.status(400).json({ error: 'Token required' });
      return;
    }

    const user = await db.get('SELECT totp_secret, totp_enabled FROM users WHERE id = ?', [req.userId]) as any;
    if (!user || !user.totp_enabled || !user.totp_secret) {
      res.status(400).json({ error: '2FA is not enabled' });
      return;
    }

    const verified = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!verified) {
      res.status(400).json({ error: 'Invalid token' });
      return;
    }

    res.json({ valid: true });
  } catch (error) {
    console.error('2FA validate error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/disable', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { token } = req.body;
    const user = await db.get('SELECT totp_secret, totp_enabled FROM users WHERE id = ?', [req.userId]) as any;

    if (!user?.totp_enabled) {
      res.status(400).json({ error: '2FA is not enabled' });
      return;
    }

    if (token) {
      const verified = speakeasy.totp.verify({
        secret: user.totp_secret,
        encoding: 'base32',
        token,
        window: 1,
      });
      if (!verified) {
        res.status(400).json({ error: 'Invalid token' });
        return;
      }
    }

    await db.run('UPDATE users SET totp_secret = NULL, totp_enabled = 0 WHERE id = ?', [req.userId]);
    res.json({ message: '2FA disabled' });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/status', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await db.get('SELECT totp_enabled FROM users WHERE id = ?', [req.userId]) as any;
    res.json({ enabled: !!user?.totp_enabled });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
