import '../../models/models.dart';

class PayrollEngine {
  static const double socialSecurityRate = 0.124;
  static const double medicareRate = 0.029;
  static const double additionalMedicareRate = 0.009;
  static const double additionalMedicareThreshold = 200000;
  static const double futaRate = 0.060;
  static const double futaWageBase = 7000;
  static const double ssWageBase2027 = 176100;

  static Future<PayrollRecord> compute941PayrollTaxes(PayrollRecord record) async {
    final ssWages = record.grossWages.clamp(0, ssWageBase2027 - record.socialSecurityWages);
    final ssTax = ssWages * (socialSecurityRate / 2);

    final medicareWages = record.grossWages;
    var medicareTax = medicareWages * (medicareRate / 2);
    if (record.grossWages > additionalMedicareThreshold) {
      medicareTax += (record.grossWages - additionalMedicareThreshold) * additionalMedicareRate;
    }

    final employerSsTax = ssWages * (socialSecurityRate / 2);
    final employerMedicareTax = medicareWages * (medicareRate / 2);
    final futaWages = record.grossWages.clamp(0, futaWageBase);
    final futaTax = futaWages * futaRate;

    return PayrollRecord(
      id: record.id, entityId: record.entityId,
      employeeName: record.employeeName,
      employeeSsnLast4: record.employeeSsnLast4,
      payPeriodStart: record.payPeriodStart,
      payPeriodEnd: record.payPeriodEnd,
      grossWages: record.grossWages,
      federalWithholding: record.federalWithholding,
      socialSecurityWages: record.socialSecurityWages + ssWages,
      socialSecurityTax: ssTax,
      medicareWages: record.medicareWages + medicareWages,
      medicareTax: medicareTax,
      stateWithholding: record.stateWithholding,
      employerSsTax: employerSsTax,
      employerMedicareTax: employerMedicareTax,
      futaTax: futaTax,
      taxYear: record.taxYear,
    );
  }

  static Future<PayrollRecord> computeW2Withholding(
    PayrollRecord record, {
    double federalAllowances = 2,
    String payPeriod = 'biweekly',
    String state = 'IL',
  }) async {
    final annualizedWages = _annualizeWages(record.grossWages, payPeriod);
    final estimatedFederalTax = _estimateFederalWithholding(annualizedWages, federalAllowances);
    return PayrollRecord(
      id: record.id, entityId: record.entityId,
      employeeName: record.employeeName,
      employeeSsnLast4: record.employeeSsnLast4,
      payPeriodStart: record.payPeriodStart,
      payPeriodEnd: record.payPeriodEnd,
      grossWages: record.grossWages,
      federalWithholding: estimatedFederalTax * _periodMultiplier(payPeriod),
      socialSecurityWages: record.socialSecurityWages,
      socialSecurityTax: record.socialSecurityTax,
      medicareWages: record.medicareWages,
      medicareTax: record.medicareTax,
      stateWithholding: record.stateWithholding,
      employerSsTax: record.employerSsTax,
      employerMedicareTax: record.employerMedicareTax,
      futaTax: record.futaTax,
      taxYear: record.taxYear,
    );
  }

  static Map<String, double> compute941QuarterlyTotals(
    List<PayrollRecord> quarterRecords,
  ) {
    return {
      'total_gross_wages': quarterRecords.fold(0.0, (s, r) => s + r.grossWages),
      'total_federal_withholding': quarterRecords.fold(0.0, (s, r) => s + r.federalWithholding),
      'total_ss_tax': quarterRecords.fold(0.0, (s, r) => s + r.socialSecurityTax),
      'total_medicare_tax': quarterRecords.fold(0.0, (s, r) => s + r.medicareTax),
      'total_employer_ss': quarterRecords.fold(0.0, (s, r) => s + r.employerSsTax),
      'total_employer_medicare': quarterRecords.fold(0.0, (s, r) => s + r.employerMedicareTax),
      'total_futa': quarterRecords.fold(0.0, (s, r) => s + r.futaTax),
    };
  }

  static double _annualizeWages(double grossWages, String payPeriod) {
    switch (payPeriod) {
      case 'weekly': return grossWages * 52;
      case 'biweekly': return grossWages * 26;
      case 'semimonthly': return grossWages * 24;
      case 'monthly': return grossWages * 12;
      default: return grossWages * 26;
    }
  }

  static double _estimateFederalWithholding(double annualWages, double allowances) {
    final stdDeduction = 14600 + (allowances * 0);
    final taxableWages = (annualWages - stdDeduction).clamp(0, annualWages);
    if (taxableWages <= 0) return 0;
    const brackets = [
      (11600, 0.10), (47150, 0.12), (100525, 0.22),
      (191950, 0.24), (243725, 0.32), (609350, 0.35),
    ];
    double tax = 0;
    double remaining = taxableWages.toDouble();
    double prevBracket = 0;
    for (final bracket in brackets) {
      final taxable = (bracket.$1 - prevBracket).clamp(0, remaining);
      tax += taxable * bracket.$2;
      remaining -= taxable;
      prevBracket = bracket.$1.toDouble();
      if (remaining <= 0) break;
    }
    if (remaining > 0) tax += remaining * 0.37;
    return tax;
  }

  static double _periodMultiplier(String payPeriod) {
    switch (payPeriod) {
      case 'weekly': return 1 / 52;
      case 'biweekly': return 1 / 26;
      case 'semimonthly': return 1 / 24;
      case 'monthly': return 1 / 12;
      default: return 1 / 26;
    }
  }
}
