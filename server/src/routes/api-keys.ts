import { Router, Response } from 'express';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const keys = await db.query(
      `SELECT id, name, key_prefix, scopes, last_used_at, expires_at, created_at
       FROM api_keys WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.userId]
    );
    res.json({ apiKeys: keys });
  } catch (error) {
    console.error('List API keys error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, scopes, orgId } = z.object({
      name: z.string().min(1).max(100),
      scopes: z.array(z.string()).default(['tax:read']),
      orgId: z.string().optional(),
    }).parse(req.body);

    const actualOrgId = orgId || req.orgId;
    if (!actualOrgId) {
      res.status(400).json({ error: 'Organization required' });
      return;
    }

    const prefix = crypto.randomBytes(4).toString('hex');
    const secret = crypto.randomBytes(32).toString('hex');
    const fullKey = `tfx_${prefix}_${secret}`;
    const keyHash = crypto.createHash('sha256').update(fullKey).digest('hex');

    const keyId = uuidv4();
    await db.run(
      `INSERT INTO api_keys (id, org_id, user_id, name, key_hash, key_prefix, scopes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [keyId, actualOrgId, req.userId, name, keyHash, prefix, JSON.stringify(scopes)]
    );

    res.status(201).json({
      id: keyId,
      name,
      keyPrefix: prefix,
      scopes,
      fullKey,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    console.error('Create API key error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const key = await db.get(
      'SELECT id FROM api_keys WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );

    if (!key) {
      res.status(404).json({ error: 'API key not found' });
      return;
    }

    await db.run('DELETE FROM api_keys WHERE id = ?', [req.params.id]);
    res.json({ message: 'API key revoked' });
  } catch (error) {
    console.error('Revoke API key error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
