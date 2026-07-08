import { Router, Request, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { db } from '../models/database';

const router = Router();

const KB: { pattern: RegExp; answer: string }[] = [
  { pattern: /entity|entities/i, answer: '**Entities** are business structures you create in TaxFlow (S Corp, C Corp, Partnership, LLC, Sole Proprietorship). Each entity can have shareholders, depreciation schedules, payroll records, and tax returns. Use the **Entities** page in the sidebar to manage them.' },
  { pattern: /s corp|s-corp|s_corp/i, answer: 'An **S Corporation** passes income through to shareholders who report it on their personal tax returns. TaxFlow handles Form 1120-S, Schedule K-1 generation, and shareholder basis tracking.' },
  { pattern: /c corp|c-corp|c_corp/i, answer: 'A **C Corporation** is a separate taxable entity. TaxFlow computes corporate income tax using progressive rates (15% on first $50k, 25% on $50k-$75k, 34% above).' },
  { pattern: /depreciation/i, answer: '**Depreciation** lets you deduct the cost of assets over their useful life. TaxFlow supports straight-line, MACRS, and Section 179 methods. Add assets in the **Depreciation** tab of any entity.' },
  { pattern: /k-1|k1|schedule k/i, answer: '**Schedule K-1** reports each shareholder\'s share of income, deductions, and credits. After computing a return, go to the **Returns** tab and click **Generate K-1s** to create them.' },
  { pattern: /payroll/i, answer: '**Payroll** records employee wages and calculates employer taxes (Social Security, Medicare, FUTA). Add payroll entries in the **Payroll** tab of any entity.' },
  { pattern: /trial balance/i, answer: 'A **Trial Balance** lists all account balances for your entity. Upload it as CSV in the **Trial Balance** tab to enable tax computation. Format: `account_id, account_name, balance, period`.' },
  { pattern: /return|compute|tax.*calculat/i, answer: 'To compute a **tax return**:\n1. Upload a trial balance in the **Trial Balance** tab\n2. Go to the **Returns** tab\n3. Select a tax year\n4. Click **Compute Return**\nThe engine will calculate income, deductions, and tax owed or refunded.' },
  { pattern: /shareholder/i, answer: '**Shareholders** own a percentage of the entity. Add them in the **Shareholders** tab with their ownership percentage and stock basis. This data is used for K-1 generation.' },
  { pattern: /org|organization/i, answer: '**Organizations** group your entities and team members. Create one via the **Organization** page. Each org has a unique slug and can have multiple members with different roles (owner, admin, member).' },
  { pattern: /admin/i, answer: 'The **Admin Dashboard** shows system-wide stats: total users, organizations, calculations, and documents. Only admin users can access it.' },
  { pattern: /export|download/i, answer: 'TaxFlow supports **exporting** tax return data to CSV and PDF. Look for export buttons on the Returns tab and Documents page.' },
  { pattern: /tax.*rate|rate|bracket/i, answer: '**2025 Corporate Tax Rates:**\n- 15% on first $50,000\n- 25% on $50,001–$75,000\n- 34% on $75,001–$10,000,000\n- 35% on $10,000,001–$15,000,000\n- 38% on $15,000,001–$18,333,333\n- 35% over $18,333,333' },
  { pattern: /hello|hi|hey/i, answer: 'Hello! I\'m your TaxFlow AI assistant. Ask me anything about creating entities, computing returns, managing shareholders, or tax rules. How can I help you today?' },
];

router.post('/ask', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { question } = req.body;
    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'Question is required' });
      return;
    }

    const match = KB.find(k => k.pattern.test(question));
    if (match) {
      res.json({ answer: match.answer });
      return;
    }

    res.json({
      answer: `I'm not sure about "${question}". Here are things I can help with:\n\n- Creating and managing **entities**\n- Computing **tax returns** and **K-1s**\n- **Depreciation** methods and schedules\n- **Payroll** and employer taxes\n- **Trial balance** uploads\n- **Corporate tax rates** and brackets\n- **Organization** and team settings\n\nTry rephrasing your question or ask something more specific!`,
    });
  } catch (error) {
    console.error('AI ask error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
