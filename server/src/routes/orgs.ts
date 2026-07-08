import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { requireRole, requireOrg } from '../middleware/rbac';
import { auditLog } from '../middleware/audit';

const router = Router();

// List user's organizations
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const orgs = await db.query(
      `SELECT o.*, om.role,
        (SELECT COUNT(*) FROM organization_members WHERE org_id = o.id) as member_count
       FROM organizations o
       JOIN organization_members om ON om.org_id = o.id AND om.user_id = ?
       ORDER BY om.joined_at`,
      [req.userId]
    );
    res.json({ organizations: orgs });
  } catch (error) {
    console.error('List orgs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get organization details
router.get('/:orgId', authMiddleware, requireOrg(), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const org = await db.get(
      `SELECT o.*,
        (SELECT COUNT(*) FROM organization_members WHERE org_id = o.id) as member_count,
        (SELECT COUNT(*) FROM api_keys WHERE org_id = o.id) as api_key_count,
        (SELECT COUNT(*) FROM webhooks WHERE org_id = o.id) as webhook_count
       FROM organizations o WHERE o.id = ?`,
      [req.params.orgId || req.orgId]
    );

    if (!org) {
      res.status(404).json({ error: 'Organization not found' });
      return;
    }

    // Get members
    const members = await db.query(
      `SELECT om.role, om.joined_at, u.id, u.email, u.full_name
       FROM organization_members om
       JOIN users u ON u.id = om.user_id
       WHERE om.org_id = ?
       ORDER BY om.joined_at`,
      [req.params.orgId || req.orgId]
    );

    res.json({ organization: org, members });
  } catch (error) {
    console.error('Get org error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create organization
router.post('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name } = z.object({
      name: z.string().min(1).max(100),
    }).parse(req.body);

    const orgId = uuidv4();
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + uuidv4().slice(0, 8);

    await db.transaction(async () => {
      await db.run(
        'INSERT INTO organizations (id, name, slug) VALUES (?, ?, ?)',
        [orgId, name, slug]
      );
      await db.run(
        'INSERT INTO organization_members (id, org_id, user_id, role) VALUES (?, ?, ?, ?)',
        [uuidv4(), orgId, req.userId, 'owner']
      );
    });

    res.status(201).json({ id: orgId, name, slug });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    console.error('Create org error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update organization
router.put('/:orgId', authMiddleware, requireOrg(), requireRole('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name } = z.object({
      name: z.string().min(1).max(100).optional(),
    }).parse(req.body);

    if (name) {
      await db.run('UPDATE organizations SET name = ?, updated_at = datetime(\'now\') WHERE id = ?', [name, req.params.orgId || req.orgId]);
    }

    res.json({ message: 'Organization updated' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete organization
router.delete('/:orgId', authMiddleware, requireOrg(), requireRole('owner'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.run('DELETE FROM organizations WHERE id = ?', [req.params.orgId || req.orgId]);
    res.json({ message: 'Organization deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Invite member (creates membership directly)
router.post('/:orgId/members', authMiddleware, requireOrg(), requireRole('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, role } = z.object({
      email: z.string().email(),
      role: z.enum(['admin', 'member', 'viewer']).default('member'),
    }).parse(req.body);

    const user = await db.get('SELECT id FROM users WHERE email = ?', [email]) as any;
    if (!user) {
      res.status(404).json({ error: 'User not found. They need to register first.' });
      return;
    }

    const existing = await db.get(
      'SELECT id FROM organization_members WHERE org_id = ? AND user_id = ?',
      [req.params.orgId || req.orgId, user.id]
    );

    if (existing) {
      res.status(409).json({ error: 'User is already a member' });
      return;
    }

    await db.run(
      'INSERT INTO organization_members (id, org_id, user_id, role) VALUES (?, ?, ?, ?)',
      [uuidv4(), req.params.orgId || req.orgId, user.id, role]
    );

    res.status(201).json({ message: 'Member added', userId: user.id, role });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update member role
router.put('/:orgId/members/:userId', authMiddleware, requireOrg(), requireRole('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role } = z.object({
      role: z.enum(['admin', 'member', 'viewer']),
    }).parse(req.body);

    // Cannot change owner's role
    const member = await db.get(
      'SELECT role FROM organization_members WHERE org_id = ? AND user_id = ?',
      [req.params.orgId || req.orgId, req.params.userId]
    ) as any;

    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    if (member.role === 'owner') {
      res.status(403).json({ error: 'Cannot change owner role' });
      return;
    }

    await db.run(
      'UPDATE organization_members SET role = ? WHERE org_id = ? AND user_id = ?',
      [role, req.params.orgId || req.orgId, req.params.userId]
    );

    res.json({ message: 'Member role updated' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove member
router.delete('/:orgId/members/:userId', authMiddleware, requireOrg(), requireRole('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const member = await db.get(
      'SELECT role FROM organization_members WHERE org_id = ? AND user_id = ?',
      [req.params.orgId || req.orgId, req.params.userId]
    ) as any;

    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    if (member.role === 'owner') {
      res.status(403).json({ error: 'Cannot remove owner' });
      return;
    }

    await db.run(
      'DELETE FROM organization_members WHERE org_id = ? AND user_id = ?',
      [req.params.orgId || req.orgId, req.params.userId]
    );

    res.json({ message: 'Member removed' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
