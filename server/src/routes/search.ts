import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { db } from '../models/database';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const q = (req.query.q as string || '').trim();
    if (!q || q.length < 1) { res.json([]); return; }

    const like = `%${q}%`;
    const results: any[] = [];

    // Search entities via the engine API
    try {
      const token = req.headers.authorization?.replace('Bearer ', '') || '';
      const engineRes = await fetch(`http://localhost:8080/entities`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (engineRes.ok) {
        const body: any = await engineRes.json();
        const entities: any[] = body.data || [];
        const ql = q.toLowerCase();
        const matched = entities.filter((e: any) =>
          (e.name || '').toLowerCase().includes(ql) ||
          (e.ein || '').toLowerCase().includes(ql) ||
          (e.state || '').toLowerCase().includes(ql)
        ).slice(0, 10);
        matched.forEach((e: any) => {
          results.push({
            type: 'entity',
            id: e.id,
            label: e.name,
            sublabel: `${e.entity_type || 'Entity'} · EIN: ${e.ein || 'N/A'} · ${e.state || ''}`,
            link: '/entities',
          });
        });
      }
    } catch { /* engine may be down */ }

    // Search documents in the server db
    try {
      const documents = await db.query(
        `SELECT id, file_name, mime_type FROM documents WHERE file_name LIKE ? LIMIT 5`,
        [like]
      );
      documents.forEach((d: any) => {
        results.push({
          type: 'document',
          id: d.id,
          label: d.file_name,
          sublabel: d.mime_type || 'Document',
          link: '/documents',
        });
      });
    } catch { /* no docs table */ }

    res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
