import { Response, NextFunction } from 'express';
import { db } from '../models/database';
import { AuthRequest } from './auth';

type Role = 'owner' | 'admin' | 'member' | 'viewer';

const ROLE_HIERARCHY: Record<Role, number> = {
  owner: 100,
  admin: 80,
  member: 50,
  viewer: 10,
};

export function requireRole(minRole: Role) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const orgId = req.params.orgId || req.body.orgId || req.query.orgId;

      if (!orgId && !req.orgId) {
        res.status(400).json({ error: 'Organization ID required' });
        return;
      }

      const actualOrgId = orgId || req.orgId;

      const member = await db.get(
        'SELECT role FROM organization_members WHERE org_id = ? AND user_id = ?',
        [actualOrgId, req.userId]
      );

      if (!member) {
        res.status(403).json({ error: 'Not a member of this organization' });
        return;
      }

      const userLevel = ROLE_HIERARCHY[member.role as Role] || 0;
      const requiredLevel = ROLE_HIERARCHY[minRole];

      if (userLevel < requiredLevel) {
        res.status(403).json({ error: 'Insufficient permissions' });
        return;
      }

      req.orgId = actualOrgId;
      req.role = member.role;
      next();
    } catch (err) {
      console.error('RBAC error:', err);
      res.status(500).json({ error: 'Authorization error' });
    }
  };
}

export function requireOrg() {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const orgId = req.params.orgId || req.body.orgId || req.query.orgId || req.orgId;
      if (!orgId) {
        res.status(400).json({ error: 'Organization ID required' });
        return;
      }

      const member = await db.get(
        'SELECT role, org_id FROM organization_members WHERE org_id = ? AND user_id = ?',
        [orgId, req.userId]
      );

      if (!member) {
        res.status(403).json({ error: 'Not a member of this organization' });
        return;
      }

      req.orgId = member.org_id;
      req.role = member.role;
      next();
    } catch (err) {
      console.error('Org check error:', err);
      res.status(500).json({ error: 'Authorization error' });
    }
  };
}
