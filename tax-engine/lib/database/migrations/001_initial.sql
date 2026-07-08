CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  totp_secret TEXT,
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  max_members INT NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member','viewer')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(org_id, user_id)
);

CREATE TABLE IF NOT EXISTS entities (
  id UUID PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  ein TEXT UNIQUE NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('s_corporation','c_corporation','partnership','llc','sole_proprietorship')),
  fiscal_year_end TEXT NOT NULL DEFAULT '12-31',
  state TEXT NOT NULL DEFAULT 'IL',
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state_code TEXT,
  zip TEXT,
  phone TEXT,
  email TEXT,
  date_formed DATE,
  accounting_method TEXT NOT NULL DEFAULT 'accrual' CHECK (accounting_method IN ('cash','accrual')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  naics_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shareholders (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  name TEXT NOT NULL,
  ssn_last4 TEXT,
  ownership_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  shares_owned INT NOT NULL DEFAULT 0,
  share_type TEXT NOT NULL DEFAULT 'common' CHECK (share_type IN ('common','preferred')),
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  state_code TEXT,
  zip TEXT,
  is_foreign BOOLEAN NOT NULL DEFAULT FALSE,
  citizenship_country TEXT DEFAULT 'US',
  stock_basis NUMERIC(14,2) NOT NULL DEFAULT 0,
  debt_basis NUMERIC(14,2) NOT NULL DEFAULT 0,
  prior_year_accumulated_earnings NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chart_of_accounts (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN (
    'asset','liability','equity','income','cost_of_goods_sold','expense','other_income','other_expense'
  )),
  tax_line_code TEXT,
  tax_line_description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(entity_id, account_number)
);

CREATE TABLE IF NOT EXISTS trial_balance_entries (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES chart_of_accounts(id),
  tax_year INT NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('beginning','end')),
  debit NUMERIC(14,2) NOT NULL DEFAULT 0,
  credit NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS depreciation_schedules (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  asset_name TEXT NOT NULL,
  asset_category TEXT NOT NULL,
  placed_in_service DATE NOT NULL,
  cost_basis NUMERIC(14,2) NOT NULL,
  salvage_value NUMERIC(14,2) NOT NULL DEFAULT 0,
  useful_life_years INT,
  depreciation_method TEXT NOT NULL CHECK (depreciation_method IN ('macrs','straight_line','declining_balance','section_179','bonus')),
  macrs_class TEXT,
  section_179_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  bonus_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  accumulated_depreciation NUMERIC(14,2) NOT NULL DEFAULT 0,
  current_year_depreciation NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_year INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payroll_records (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  employee_ssn_last4 TEXT,
  pay_period_start DATE NOT NULL,
  pay_period_end DATE NOT NULL,
  gross_wages NUMERIC(14,2) NOT NULL DEFAULT 0,
  federal_withholding NUMERIC(14,2) NOT NULL DEFAULT 0,
  social_security_wages NUMERIC(14,2) NOT NULL DEFAULT 0,
  social_security_tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  medicare_wages NUMERIC(14,2) NOT NULL DEFAULT 0,
  medicare_tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  state_withholding NUMERIC(14,2) NOT NULL DEFAULT 0,
  employer_ss_tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  employer_medicare_tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  futa_tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_year INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tax_returns (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  tax_year INT NOT NULL,
  return_type TEXT NOT NULL CHECK (return_type IN ('1120s','1120','1065','1040')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','computed','review','accepted','rejected','filed')),
  return_json JSONB,
  total_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_deductions NUMERIC(14,2) NOT NULL DEFAULT 0,
  taxable_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_tax NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_payments NUMERIC(14,2) NOT NULL DEFAULT 0,
  refund_or_owing NUMERIC(14,2) NOT NULL DEFAULT 0,
  preparer_notes TEXT,
  filed_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS k1_records (
  id UUID PRIMARY KEY,
  return_id UUID NOT NULL REFERENCES tax_returns(id) ON DELETE CASCADE,
  shareholder_id UUID NOT NULL REFERENCES shareholders(id) ON DELETE CASCADE,
  tax_year INT NOT NULL,
  k1_type TEXT NOT NULL DEFAULT '1120s' CHECK (k1_type IN ('1120s','1065')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','final','issued')),
  k1_json JSONB,
  ordinary_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  net_rental_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  interest_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  dividend_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  royalty_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  net_capital_gain NUMERIC(14,2) NOT NULL DEFAULT 0,
  charitable_contributions NUMERIC(14,2) NOT NULL DEFAULT 0,
  section_179_deduction NUMERIC(14,2) NOT NULL DEFAULT 0,
  other_deductions NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS carryover_tracker (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('nol','capital_loss','charitable','qbi_basis','amd')),
  tax_year INT NOT NULL,
  amount_originated NUMERIC(14,2) NOT NULL,
  amount_used NUMERIC(14,2) NOT NULL DEFAULT 0,
  amount_remaining NUMERIC(14,2) NOT NULL,
  expiration_year INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS state_apportionment (
  id UUID PRIMARY KEY,
  entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
  tax_year INT NOT NULL,
  state TEXT NOT NULL,
  sales_factor NUMERIC(8,5) NOT NULL DEFAULT 0,
  property_factor NUMERIC(8,5) NOT NULL DEFAULT 0,
  payroll_factor NUMERIC(8,5) NOT NULL DEFAULT 0,
  apportionment_pct NUMERIC(8,5) NOT NULL DEFAULT 0,
  state_taxable_income NUMERIC(14,2) NOT NULL DEFAULT 0,
  state_tax_rate NUMERIC(5,3) NOT NULL DEFAULT 0,
  state_tax_due NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(entity_id, tax_year, state)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY,
  org_id UUID REFERENCES organizations(id),
  user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  resource_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  device_info TEXT,
  ip_address TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
