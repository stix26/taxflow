import { Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../models/database';
import { AuthRequest } from './auth';

export function auditLog(action: string, resource: string) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    const originalJson = res.json.bind(res);

    res.json = function (body: any): Response {
      db.run(
        `INSERT INTO audit_logs (id, org_id, user_id, action, resource, resource_id, details, ip_address, user_agent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          req.orgId || null,
          req.userId || null,
          action,
          resource,
          req.params.id || body?.id || null,
          JSON.stringify({ method: req.method, path: req.path }),
          req.ip,
          req.headers['user-agent'] || '',
        ]
      ).catch(err => console.error('Audit log error:', err));

      return originalJson(body);
    };

    next();
  };
}
