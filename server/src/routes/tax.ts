import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';
import { db } from '../models/database';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import rateLimit from 'express-rate-limit';
import { TAX_BRACKETS, type TaxBracket } from '../utils/taxBrackets';

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: config.rateLimit.upload.windowMs,
  max: config.rateLimit.upload.max,
  message: { error: 'Too many upload requests' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================================
// TAX PROFILE & CALCULATION ROUTES
// ============================================================

const STANDARD_DEDUCTION_2025: Record<string, number> = {
  single: 15000,
  married_joint: 30000,
  married_separate: 15000,
  head_of_household: 22500,
  qualifying_widow: 30000,
};

function calculateTax(income: number, filingStatus: string): {
  bracketDetails: { bracket: TaxBracket; amountInBracket: number; taxInBracket: number }[];
  totalTax: number;
  marginalRate: number;
} {
  const brackets = TAX_BRACKETS[filingStatus] || TAX_BRACKETS.single;
  let totalTax = 0;
  let marginalRate = 0;
  let remaining = income;
  const bracketDetails: { bracket: TaxBracket; amountInBracket: number; taxInBracket: number }[] = [];

  for (const bracket of brackets) {
    if (remaining <= 0) break;
    const bracketSize = bracket.max === Infinity ? remaining : Math.min(remaining, bracket.max - bracket.min);
    const taxInBracket = bracketSize * bracket.rate;
    bracketDetails.push({ bracket, amountInBracket: bracketSize, taxInBracket });
    totalTax += taxInBracket;
    remaining -= bracketSize;
    marginalRate = bracket.rate;
  }

  return { bracketDetails, totalTax, marginalRate };
}

router.get('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const profile = await db.get(
      'SELECT * FROM tax_profiles WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [req.userId]
    );
    res.json({ profile: profile || null });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { filingStatus, annualIncome, additionalIncome, traditional401k, roth401k,
            traditionalIra, rothIra, hsaContributions, itemizedDeductions,
            dependents, childTaxCreditEligible, federalTaxWithheld, stateTaxWithheld,
            estimatedTaxPayments } = req.body;

    const existing = await db.get(
      'SELECT id FROM tax_profiles WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [req.userId]
    );

    const standardDeduction = STANDARD_DEDUCTION_2025[filingStatus] || STANDARD_DEDUCTION_2025.single;
    const profileData = {
      user_id: req.userId,
      org_id: req.orgId || null,
      filing_status: filingStatus || 'single',
      annual_income: Math.max(0, annualIncome || 0),
      additional_income: Math.max(0, additionalIncome || 0),
      traditional_401k: Math.max(0, traditional401k || 0),
      roth_401k: Math.max(0, roth401k || 0),
      traditional_ira: Math.max(0, traditionalIra || 0),
      roth_ira: Math.max(0, rothIra || 0),
      hsa_contributions: Math.max(0, hsaContributions || 0),
      itemized_deductions: Math.max(0, itemizedDeductions || 0),
      standard_deduction: standardDeduction,
      dependents: Math.max(0, Math.min(Math.round(dependents || 0), 50)),
      child_tax_credit_eligible: childTaxCreditEligible ? 1 : 0,
      federal_tax_withheld: Math.max(0, federalTaxWithheld || 0),
      state_tax_withheld: Math.max(0, stateTaxWithheld || 0),
      estimated_tax_payments: Math.max(0, estimatedTaxPayments || 0),
    };

    let profileId: string;
    const keys = Object.keys(profileData);
    const values = keys.map(k => profileData[k as keyof typeof profileData]);
    if (existing) {
      profileId = existing.id;
      const setClauses = keys.map(k => `${k} = ?`).join(', ');
      await db.run(
        `UPDATE tax_profiles SET ${setClauses}, updated_at = datetime('now') WHERE id = ?`,
        [...values, profileId]
      );
    } else {
      profileId = uuidv4();
      const placeholders = keys.map(() => '?').join(', ');
      await db.run(
        `INSERT INTO tax_profiles (id, ${keys.join(', ')}) VALUES (?, ${placeholders})`,
        [profileId, ...values]
      );
    }

    res.json({ message: 'Profile saved', profileId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/calculate', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { filingStatus, annualIncome, additionalIncome, traditional401k, roth401k,
            traditionalIra, rothIra, hsaContributions, itemizedDeductions,
            dependents, childTaxCreditEligible, federalTaxWithheld, stateTaxWithheld,
            estimatedTaxPayments } = req.body;

    const totalIncome = Math.max(0, (annualIncome || 0) + (additionalIncome || 0));
    const preTaxDeductions = Math.max(0, (traditional401k || 0) + (traditionalIra || 0) + (hsaContributions || 0));
    const adjustedGrossIncome = Math.max(0, totalIncome - preTaxDeductions);
    const standardDeduction = STANDARD_DEDUCTION_2025[filingStatus] || STANDARD_DEDUCTION_2025.single;
    const itemized = Math.max(0, itemizedDeductions || 0);
    const usedStandardDeduction = standardDeduction >= itemized;
    const totalDeductions = usedStandardDeduction ? standardDeduction : itemized;
    const taxableIncome = Math.max(0, adjustedGrossIncome - totalDeductions);

    const { bracketDetails, totalTax, marginalRate } = calculateTax(taxableIncome, filingStatus || 'single');

    const effectiveTaxRate = taxableIncome > 0 ? totalTax / taxableIncome : 0;

    const childCredit = (childTaxCreditEligible && dependents > 0)
      ? Math.min(dependents * 2000, totalTax) : 0;
    const totalCredits = childCredit;
    const netTax = Math.max(0, totalTax - totalCredits);

    const ssTax = Math.min(Math.max(0, totalIncome), 176100) * 0.124;
    const medicareTax = totalIncome * 0.029;
    const totalPayrollTax = ssTax + medicareTax;
    const effectivePayrollTaxRate = totalIncome > 0 ? totalPayrollTax / totalIncome : 0;
    const totalTaxBurden = netTax + totalPayrollTax;

    const totalWithheld = (federalTaxWithheld || 0) + (stateTaxWithheld || 0) + (estimatedTaxPayments || 0);
    const estimatedRefundOrOwing = totalWithheld - netTax;

    const calculation = {
      totalIncome,
      preTaxDeductions,
      adjustedGrossIncome,
      standardDeduction,
      itemizedDeductions: itemized,
      totalDeductions,
      usedStandardDeduction,
      taxableIncome,
      bracketDetails,
      totalTax,
      marginalTaxRate: marginalRate,
      effectiveTaxRate,
      childTaxCredit: childCredit,
      totalCredits,
      netTax,
      socialSecurityTax: ssTax,
      medicareTax,
      totalPayrollTax,
      effectivePayrollTaxRate,
      totalTaxBurden,
      estimatedRefundOrOwing,
    };

    const calcId = uuidv4();
    await db.run(
      `INSERT INTO tax_calculations (id, user_id, org_id, total_income, adjusted_gross_income,
         taxable_income, total_tax, effective_tax_rate, marginal_tax_rate, standard_deduction_used,
         total_deductions, tax_credits, estimated_refund_or_owing, details_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [calcId, req.userId, req.orgId || null, totalIncome, adjustedGrossIncome,
       taxableIncome, totalTax, effectiveTaxRate, marginalRate, usedStandardDeduction ? 1 : 0,
       totalDeductions, totalCredits, estimatedRefundOrOwing, JSON.stringify(calculation)]
    );

    res.json({ calculation, calculationId: calcId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/history', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const calculations = await db.query(
      `SELECT id, calculation_date, total_income, taxable_income, total_tax,
              effective_tax_rate, estimated_refund_or_owing
       FROM tax_calculations WHERE user_id = ? ORDER BY calculation_date DESC LIMIT 50`,
      [req.userId]
    );
    res.json({ calculations });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/calculation/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const row = await db.get(
      'SELECT * FROM tax_calculations WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    if (!row) {
      res.status(404).json({ error: 'Calculation not found' });
      return;
    }
    const details = row.details_json ? JSON.parse(row.details_json) : {};
    res.json({ calculation: { ...row, ...details } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/pdf',
      'image/jpeg', 'image/png', 'image/tiff',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

router.post('/documents/upload', authMiddleware, uploadLimiter, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }
    const id = uuidv4();
    const { filename, originalname, size, mimetype } = req.file;
    const description = (req.body.description || '').slice(0, 500);
    await db.run(
      'INSERT INTO documents (id, user_id, org_id, file_name, file_size, mime_type, storage_path, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, req.userId, req.orgId || null, originalname, size, mimetype, filename, description],
    );
    const doc = await db.get('SELECT * FROM documents WHERE id = ?', [id]);
    res.status(201).json({ message: 'File uploaded successfully', document: doc });
  } catch (err: any) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Upload failed' });
  }
});

router.get('/documents', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const docs = await db.query(
      'SELECT * FROM documents WHERE user_id = ? ORDER BY uploaded_at DESC',
      [req.userId],
    );
    res.json({ documents: docs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/documents/:id/download', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await db.get('SELECT * FROM documents WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const filePath = path.join(__dirname, '../../uploads', doc.storage_path);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found on disk' });
      return;
    }
    res.download(filePath, doc.file_name);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/documents/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const doc = await db.get('SELECT * FROM documents WHERE id = ? AND user_id = ?', [req.params.id, req.userId]);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const filePath = path.join(__dirname, '../../uploads', doc.storage_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await db.run('DELETE FROM documents WHERE id = ?', [req.params.id]);
    res.json({ message: 'Document deleted' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
