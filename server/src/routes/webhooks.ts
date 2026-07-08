import { Router, Response } from 'express';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { requireOrg, requireRole } from '../middleware/rbac';

const router = Router();

// List webhooks for organization
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const webhooks = await db.query(
      `SELECT id, url, events, active, last_success_at, last_failure_at, created_at
       FROM webhooks
       WHERE org_id = ?
       ORDER BY created_at DESC`,
      [req.orgId]
    );
    res.json({ webhooks });
  } catch (error) {
    console.error('List webhooks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create webhook
router.post('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { url, events } = z.object({
      url: z.string().url().max(500),
      events: z.array(z.enum([
        'tax.calculation.created',
        'tax.profile.updated',
        'document.uploaded',
        'document.deleted',
        'member.added',
        'member.removed',
      ])).min(1),
    }).parse(req.body);

    if (!req.orgId) {
      res.status(400).json({ error: 'Organization required' });
      return;
    }

    const webhookId = uuidv4();
    const secret = crypto.randomBytes(32).toString('hex');

    await db.run(
      `INSERT INTO webhooks (id, org_id, url, secret, events)
       VALUES (?, ?, ?, ?, ?)`,
      [webhookId, req.orgId, url, secret, JSON.stringify(events)]
    );

    res.status(201).json({
      id: webhookId,
      url,
      events,
      secret, // Only shown once
      active: true,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    console.error('Create webhook error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update webhook
router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = z.object({
      url: z.string().url().max(500).optional(),
      events: z.array(z.string()).min(1).optional(),
      active: z.boolean().optional(),
    }).parse(req.body);

    const sets: string[] = [];
    const params: any[] = [];

    if (data.url) { sets.push('url = ?'); params.push(data.url); }
    if (data.events) { sets.push('events = ?'); params.push(JSON.stringify(data.events)); }
    if (data.active !== undefined) { sets.push('active = ?'); params.push(data.active ? 1 : 0); }
    sets.push("updated_at = datetime('now')");

    params.push(req.params.id);

    await db.run(
      `UPDATE webhooks SET ${sets.join(', ')} WHERE id = ?`,
      params
    );

    res.json({ message: 'Webhook updated' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete webhook
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.run('DELETE FROM webhooks WHERE id = ?', [req.params.id]);
    res.json({ message: 'Webhook deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get delivery history for a webhook
router.get('/:id/deliveries', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deliveries = await db.query(
      `SELECT id, event, status, response_code, created_at
       FROM webhook_deliveries
       WHERE webhook_id = ?
       ORDER BY created_at DESC LIMIT 50`,
      [req.params.id]
    );
    res.json({ deliveries });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
