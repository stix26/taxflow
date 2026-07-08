import { Router, Response } from 'express';
import { db } from '../models/database';
import { AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

// Export all user data (GDPR)
router.get('/user-data', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await db.get(
      'SELECT id, email, full_name, totp_enabled, created_at FROM users WHERE id = ?',
      [req.userId]
    );

    const profiles = await db.query(
      'SELECT * FROM tax_profiles WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );

    const calculations = await db.query(
      'SELECT id, calculation_date, total_income, taxable_income, total_tax, effective_tax_rate, estimated_refund_or_owing FROM tax_calculations WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );

    const documents = await db.query(
      'SELECT id, file_name, file_size, mime_type, description, uploaded_at FROM documents WHERE user_id = ? ORDER BY uploaded_at DESC',
      [req.userId]
    );

    res.json({
      exportedAt: new Date().toISOString(),
      user,
      taxProfiles: profiles,
      taxCalculations: calculations,
      documents,
    });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Export calculations as CSV
router.get('/calculations/csv', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const calculations = await db.query(
      `SELECT calculation_date, total_income, adjusted_gross_income, taxable_income,
              total_tax, effective_tax_rate, marginal_tax_rate, estimated_refund_or_owing
       FROM tax_calculations WHERE user_id = ? ORDER BY calculation_date DESC`,
      [req.userId]
    ) as any[];

    if (calculations.length === 0) {
      res.status(404).json({ error: 'No calculations to export' });
      return;
    }

    const headers = Object.keys(calculations[0]).join(',');
    const rows = calculations.map(r => Object.values(r).join(',')).join('\n');
    const csv = `${headers}\n${rows}`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="taxflow-calculations.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete all user data (GDPR)
router.delete('/user-data', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.transaction(async () => {
      await db.run('DELETE FROM documents WHERE user_id = ?', [req.userId]);
      await db.run('DELETE FROM tax_calculations WHERE user_id = ?', [req.userId]);
      await db.run('DELETE FROM tax_profiles WHERE user_id = ?', [req.userId]);
      await db.run('DELETE FROM sessions WHERE user_id = ?', [req.userId]);
      await db.run('DELETE FROM refresh_tokens WHERE user_id = ?', [req.userId]);
      await db.run('DELETE FROM organization_members WHERE user_id = ?', [req.userId]);
      await db.run('DELETE FROM users WHERE id = ?', [req.userId]);
    });

    res.json({ message: 'All user data deleted permanently' });
  } catch (error) {
    console.error('Delete user data error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
