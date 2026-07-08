import { Router, Response } from 'express';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

// Check if user is admin
async function requireAdmin(req: AuthRequest, res: Response, next: Function): Promise<void> {
  // Admins are identified by having 'admin' role in the system
  // For simplicity, check if user has an org with 'owner' role
  const orgs = await db.query(
    'SELECT role FROM organization_members WHERE user_id = ? AND role = ? LIMIT 1',
    [req.userId, 'owner']
  );
  
  if (!orgs || orgs.length === 0) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  
  next();
}

// System stats
router.get('/stats', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM organizations) as total_organizations,
        (SELECT COUNT(*) FROM tax_calculations) as total_calculations,
        (SELECT COUNT(*) FROM documents) as total_documents,
        (SELECT COUNT(*) FROM audit_logs) as total_audit_events,
        (SELECT COUNT(*) FROM api_keys) as total_api_keys,
        (SELECT COUNT(*) FROM webhooks) as total_webhooks
    `);
    res.json({ stats: result[0] });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List all users (paginated)
router.get('/users', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    const users = await db.query(
      `SELECT id, email, full_name, totp_enabled, email_verified, created_at
       FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const total = await db.get('SELECT COUNT(*) as count FROM users') as any;

    res.json({ users, total: total?.count || 0, page, limit });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Audit log
router.get('/audit-log', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    const events = await db.query(
      `SELECT al.*, u.email, u.full_name
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    const total = await db.get('SELECT COUNT(*) as count FROM audit_logs') as any;

    res.json({ events, total: total?.count || 0, page, limit });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
