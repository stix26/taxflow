CREATE TABLE IF NOT EXISTS tax_calculations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
  profile_id TEXT REFERENCES tax_profiles(id) ON DELETE SET NULL,
  calculation_date TEXT NOT NULL DEFAULT (datetime('now')),
  total_income REAL NOT NULL,
  adjusted_gross_income REAL NOT NULL,
  taxable_income REAL NOT NULL,
  total_tax REAL NOT NULL,
  effective_tax_rate REAL NOT NULL,
  marginal_tax_rate REAL NOT NULL,
  standard_deduction_used INTEGER NOT NULL DEFAULT 1,
  total_deductions REAL NOT NULL,
  tax_credits REAL NOT NULL DEFAULT 0,
  estimated_refund_or_owing REAL NOT NULL DEFAULT 0,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
