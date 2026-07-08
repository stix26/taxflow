import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sessions = await db.query(
      `SELECT id, device_info, ip_address, last_used_at, created_at
       FROM sessions
       WHERE user_id = ? AND expires_at > datetime('now')
       ORDER BY last_used_at DESC`,
      [req.userId]
    );

    res.json({ sessions });
  } catch (error) {
    console.error('List sessions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const session = await db.get(
      'SELECT * FROM sessions WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );

    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    await db.run('DELETE FROM sessions WHERE id = ?', [req.params.id]);

    res.json({ message: 'Session revoked' });
  } catch (error) {
    console.error('Revoke session error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.run(
      'DELETE FROM sessions WHERE user_id = ?',
      [req.userId]
    );
    res.json({ message: 'All sessions revoked' });
  } catch (error) {
    console.error('Revoke all sessions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
