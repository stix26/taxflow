// 2025-2026 US Federal Tax Brackets
export interface TaxBracket {
  min: number;
  max: number;
  rate: number;
}

export interface TaxBracketsByStatus {
  [key: string]: TaxBracket[];
}

export const TAX_BRACKETS: TaxBracketsByStatus = {
  single: [
    { min: 0, max: 11925, rate: 0.10 },
    { min: 11925, max: 48475, rate: 0.12 },
    { min: 48475, max: 103350, rate: 0.22 },
    { min: 103350, max: 197300, rate: 0.24 },
    { min: 197300, max: 250525, rate: 0.32 },
    { min: 250525, max: 626350, rate: 0.35 },
    { min: 626350, max: Infinity, rate: 0.37 },
  ],
  married_joint: [
    { min: 0, max: 23850, rate: 0.10 },
    { min: 23850, max: 96950, rate: 0.12 },
    { min: 96950, max: 206700, rate: 0.22 },
    { min: 206700, max: 394600, rate: 0.24 },
    { min: 394600, max: 501050, rate: 0.32 },
    { min: 501050, max: 751600, rate: 0.35 },
    { min: 751600, max: Infinity, rate: 0.37 },
  ],
  married_separate: [
    { min: 0, max: 11925, rate: 0.10 },
    { min: 11925, max: 48475, rate: 0.12 },
    { min: 48475, max: 103350, rate: 0.22 },
    { min: 103350, max: 197300, rate: 0.24 },
    { min: 197300, max: 250525, rate: 0.32 },
    { min: 250525, max: 375800, rate: 0.35 },
    { min: 375800, max: Infinity, rate: 0.37 },
  ],
  head_household: [
    { min: 0, max: 17000, rate: 0.10 },
    { min: 17000, max: 64850, rate: 0.12 },
    { min: 64850, max: 103350, rate: 0.22 },
    { min: 103350, max: 197300, rate: 0.24 },
    { min: 197300, max: 250525, rate: 0.32 },
    { min: 250525, max: 626350, rate: 0.35 },
    { min: 626350, max: Infinity, rate: 0.37 },
  ],
};

// Standard Deductions 2025-2026
export const STANDARD_DEDUCTIONS: { [key: string]: number } = {
  single: 15000,
  married_joint: 30000,
  married_separate: 15000,
  head_household: 22500,
};

// Tax Credits
export const CHILD_TAX_CREDIT = 2000; // per qualifying child
export const ADDITIONAL_CHILD_TAX_CREDIT = 1700;

// Social Security and Medicare
export const SOCIAL_SECURITY_RATE = 0.062;
export const SOCIAL_SECURITY_WAGE_BASE = 176100; // 2025-2026 limit
export const MEDICARE_RATE = 0.0145;
export const ADDITIONAL_MEDICARE_RATE = 0.009;
export const ADDITIONAL_MEDICARE_THRESHOLD: { [key: string]: number } = {
  single: 200000,
  married_joint: 250000,
  married_separate: 125000,
  head_household: 200000,
};

// 401k and IRA Contribution Limits 2025-2026
export const TRADITIONAL_401K_LIMIT = 23500;
export const IRA_LIMIT = 7000;
export const IRA_CATCHUP_LIMIT = 1000; // Age 50+
export const HSA_LIMIT_SELF = 4300;
export const HSA_LIMIT_FAMILY = 8550;

export function calculateTax(taxableIncome: number, filingStatus: string): {
  brackets: { bracket: TaxBracket; amountInBracket: number; taxInBracket: number }[];
  totalTax: number;
  marginalRate: number;
} {
  const brackets = TAX_BRACKETS[filingStatus] || TAX_BRACKETS.single;
  let totalTax = 0;
  let marginalRate = 0;
  const bracketDetails: { bracket: TaxBracket; amountInBracket: number; taxInBracket: number }[] = [];

  for (const bracket of brackets) {
    if (taxableIncome <= bracket.min) break;

    const amountInBracket = Math.min(taxableIncome, bracket.max) - bracket.min;
    if (amountInBracket > 0) {
      const taxInBracket = amountInBracket * bracket.rate;
      totalTax += taxInBracket;
      marginalRate = bracket.rate;
      bracketDetails.push({ bracket, amountInBracket, taxInBracket });
    }
  }

  return { brackets: bracketDetails, totalTax, marginalRate };
}

export interface TaxCalculationInput {
  filingStatus: string;
  annualIncome: number;
  additionalIncome: number;
  traditional401k: number;
  traditionalIra: number;
  hsaContributions: number;
  itemizedDeductions: number;
  dependents: number;
  childTaxCreditEligible: boolean;
  federalTaxWithheld: number;
  estimatedTaxPayments: number;
}

export interface TaxCalculationResult {
  totalIncome: number;
  preTaxDeductions: number;
  adjustedGrossIncome: number;
  standardDeduction: number;
  itemizedDeductions: number;
  totalDeductions: number;
  usedStandardDeduction: boolean;
  taxableIncome: number;
  bracketDetails: { bracket: TaxBracket; amountInBracket: number; taxInBracket: number }[];
  totalTax: number;
  marginalTaxRate: number;
  effectiveTaxRate: number;
  childTaxCredit: number;
  totalCredits: number;
  netTax: number;
  socialSecurityTax: number;
  medicareTax: number;
  totalPayrollTax: number;
  effectivePayrollTaxRate: number;
  totalTaxBurden: number;
  estimatedRefundOrOwing: number;
}

export function calculateFullTax(input: TaxCalculationInput): TaxCalculationResult {
  const {
    filingStatus,
    annualIncome,
    additionalIncome,
    traditional401k,
    traditionalIra,
    hsaContributions,
    itemizedDeductions,
    dependents,
    childTaxCreditEligible,
    federalTaxWithheld,
    estimatedTaxPayments,
  } = input;

  // Total income
  const totalIncome = annualIncome + additionalIncome;

  // Pre-tax deductions (limited by actual amounts and legal limits)
  const preTaxDeductions = Math.min(traditional401k, TRADITIONAL_401K_LIMIT) +
    Math.min(traditionalIra, IRA_LIMIT) +
    Math.min(hsaContributions, HSA_LIMIT_SELF);

  // Adjusted Gross Income (AGI)
  const adjustedGrossIncome = Math.max(0, totalIncome - preTaxDeductions);

  // Standard deduction for filing status
  const standardDeduction = STANDARD_DEDUCTIONS[filingStatus] || STANDARD_DEDUCTIONS.single;

  // Choose larger of standard or itemized
  const usedStandardDeduction = standardDeduction >= itemizedDeductions;
  const totalDeductions = usedStandardDeduction ? standardDeduction : itemizedDeductions;

  // Taxable income
  const taxableIncome = Math.max(0, adjustedGrossIncome - totalDeductions);

  // Calculate tax
  const { brackets: bracketDetails, totalTax, marginalRate } = calculateTax(taxableIncome, filingStatus);

  // Effective tax rate
  const effectiveTaxRate = taxableIncome > 0 ? totalTax / taxableIncome : 0;

  // Child Tax Credit ($2,000 per qualifying child under 17)
  // Phase out: begins at $200,000 AGI ($400,000 married joint), reduced by $50 per $1,000 over threshold
  let childTaxCredit = 0;
  if (childTaxCreditEligible && dependents > 0) {
    const phaseOutStart = filingStatus === 'married_joint' ? 400000 : 200000;
    const excessAgi = Math.max(0, adjustedGrossIncome - phaseOutStart);
    const reduction = Math.floor(excessAgi / 1000) * 50;
    const maxCredit = dependents * CHILD_TAX_CREDIT;
    childTaxCredit = Math.max(0, maxCredit - reduction);
  }

  const totalCredits = childTaxCredit;
  const netTax = Math.max(0, totalTax - totalCredits);

  // Payroll taxes (Social Security + Medicare)
  const ssWages = Math.min(totalIncome, SOCIAL_SECURITY_WAGE_BASE);
  const socialSecurityTax = ssWages * SOCIAL_SECURITY_RATE;

  const medicareThreshold = ADDITIONAL_MEDICARE_THRESHOLD[filingStatus] || ADDITIONAL_MEDICARE_THRESHOLD.single;
  let medicareTax = totalIncome * MEDICARE_RATE;
  if (totalIncome > medicareThreshold) {
    medicareTax += (totalIncome - medicareThreshold) * ADDITIONAL_MEDICARE_RATE;
  }

  const totalPayrollTax = socialSecurityTax + medicareTax;
  const effectivePayrollTaxRate = totalIncome > 0 ? totalPayrollTax / totalIncome : 0;
  const totalTaxBurden = netTax + totalPayrollTax;

  // Already paid (withholding + estimated payments)
  const totalPayments = federalTaxWithheld + estimatedTaxPayments;

  // Refund or amount owing (positive = refund, negative = owe)
  const estimatedRefundOrOwing = totalPayments - netTax;

  return {
    totalIncome,
    preTaxDeductions,
    adjustedGrossIncome,
    standardDeduction,
    itemizedDeductions,
    totalDeductions,
    usedStandardDeduction,
    taxableIncome,
    bracketDetails,
    totalTax,
    marginalTaxRate: marginalRate,
    effectiveTaxRate,
    childTaxCredit,
    totalCredits,
    netTax,
    socialSecurityTax,
    medicareTax,
    totalPayrollTax,
    effectivePayrollTaxRate,
    totalTaxBurden,
    estimatedRefundOrOwing,
  };
}
