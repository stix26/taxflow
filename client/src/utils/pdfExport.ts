import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { TaxCalculationResult, BracketDetail } from './api';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatPercent(value: number): string {
  return (value * 100).toFixed(2) + '%';
}

/**
 * Generate a professional PDF tax report from a calculation result.
 * Uses jspdf + jspdf-autotable for clean table rendering.
 */
export function exportTaxReportPdf(
  calculation: TaxCalculationResult,
  fileName: string = 'TaxFlow-Tax-Report.pdf'
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // ---------- Colors ----------
  const primaryColor: [number, number, number] = [37, 99, 235]; // blue-600
  const lightGray: [number, number, number] = [249, 250, 251];
  const darkGray: [number, number, number] = [75, 85, 99];
  const black: [number, number, number] = [17, 24, 39];

  // ---------- Header ----------
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('TaxFlow Tax Report', 14, 20);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Generated on ' + new Date().toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  }), 14, 32);

  // ---------- Summary Section ----------
  let yPos = 52;

  doc.setTextColor(...black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary', 14, yPos);
  yPos += 8;

  const summaryRows: [string, string][] = [
    ['Total Income', formatCurrency(calculation.totalIncome)],
    ['Pre-tax Deductions', formatCurrency(calculation.preTaxDeductions)],
    ['Adjusted Gross Income', formatCurrency(calculation.adjustedGrossIncome)],
    ['Standard Deduction', formatCurrency(calculation.standardDeduction)],
    ['Itemized Deductions', formatCurrency(calculation.itemizedDeductions)],
    ['Total Deductions', formatCurrency(calculation.totalDeductions)],
    ['Deduction Type', calculation.usedStandardDeduction ? 'Standard' : 'Itemized'],
    ['Taxable Income', formatCurrency(calculation.taxableIncome)],
    ['Total Tax (Federal)', formatCurrency(calculation.totalTax)],
    ['Marginal Tax Rate', formatPercent(calculation.marginalTaxRate)],
    ['Effective Tax Rate', formatPercent(calculation.effectiveTaxRate)],
  ];

  (doc as any).autoTable({
    startY: yPos,
    head: [['Category', 'Amount']],
    body: summaryRows,
    theme: 'grid',
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 10,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: black,
    },
    alternateRowStyles: {
      fillColor: lightGray,
    },
    columnStyles: {
      0: { cellWidth: 80, fontStyle: 'bold' },
      1: { cellWidth: 60, halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  yPos = (doc as any).lastAutoTable.finalY + 12;

  // ---------- Bracket Breakdown ----------
  if (calculation.bracketDetails && calculation.bracketDetails.length > 0) {
    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    }

    doc.setTextColor(...black);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Tax Bracket Breakdown', 14, yPos);
    yPos += 8;

    const bracketRows: [string, string, string][] = calculation.bracketDetails.map(
      (b: BracketDetail) => [
        `${formatCurrency(b.bracket.min)} – ${b.bracket.max === Infinity ? '∞' : formatCurrency(b.bracket.max)}`,
        formatCurrency(b.amountInBracket),
        formatCurrency(b.taxInBracket),
      ]
    );

    (doc as any).autoTable({
      startY: yPos,
      head: [['Income Range', 'Amount in Bracket', 'Tax in Bracket']],
      body: bracketRows,
      theme: 'grid',
      headStyles: {
        fillColor: primaryColor,
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 10,
      },
      bodyStyles: {
        fontSize: 9,
        textColor: black,
      },
      alternateRowStyles: {
        fillColor: lightGray,
      },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 50, halign: 'right' },
        2: { cellWidth: 50, halign: 'right' },
      },
      margin: { left: 14, right: 14 },
    });

    yPos = (doc as any).lastAutoTable.finalY + 12;
  }

  // ---------- Credits & Payroll ----------
  if (yPos > 210) {
    doc.addPage();
    yPos = 20;
  }

  doc.setTextColor(...black);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Credits & Payroll Taxes', 14, yPos);
  yPos += 8;

  const creditRows: [string, string][] = [
    ['Child Tax Credit', formatCurrency(calculation.childTaxCredit)],
    ['Total Credits', formatCurrency(calculation.totalCredits)],
    ['Net Tax After Credits', formatCurrency(calculation.netTax)],
    ['Social Security Tax', formatCurrency(calculation.socialSecurityTax)],
    ['Medicare Tax', formatCurrency(calculation.medicareTax)],
    ['Total Payroll Tax', formatCurrency(calculation.totalPayrollTax)],
    ['Effective Payroll Tax Rate', formatPercent(calculation.effectivePayrollTaxRate)],
    ['Total Tax Burden', formatCurrency(calculation.totalTaxBurden)],
  ];

  (doc as any).autoTable({
    startY: yPos,
    head: [['Category', 'Amount']],
    body: creditRows,
    theme: 'grid',
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 10,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: black,
    },
    alternateRowStyles: {
      fillColor: lightGray,
    },
    columnStyles: {
      0: { cellWidth: 80, fontStyle: 'bold' },
      1: { cellWidth: 60, halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  yPos = (doc as any).lastAutoTable.finalY + 12;

  // ---------- Refund / Owing ----------
  if (yPos > 260) {
    doc.addPage();
    yPos = 20;
  }

  const isRefund = calculation.estimatedRefundOrOwing >= 0;
  doc.setFillColor(...primaryColor);
  doc.rect(14, yPos, pageWidth - 28, 20, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(
    isRefund
      ? `Estimated Refund: ${formatCurrency(calculation.estimatedRefundOrOwing)}`
      : `Estimated Amount Owed: ${formatCurrency(Math.abs(calculation.estimatedRefundOrOwing))}`,
    20,
    yPos + 13
  );

  yPos += 32;

  // ---------- Footer ----------
  doc.setTextColor(...darkGray);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'This report is for informational purposes only and does not constitute professional tax advice.',
    14,
    yPos + 10
  );
  doc.text(
    'Generated by TaxFlow — US Federal Tax Calculator',
    14,
    yPos + 16
  );

  // Save the PDF
  doc.save(fileName);
}
