import '../models/models.dart';

class PayrollRecord {
  final String id;
  final String entityId;
  final String employeeName;
  final String? employeeSsnLast4;
  final DateTime payPeriodStart;
  final DateTime payPeriodEnd;
  final double grossWages;
  final double federalWithholding;
  final double socialSecurityWages;
  final double socialSecurityTax;
  final double medicareWages;
  final double medicareTax;
  final double stateWithholding;
  final double employerSsTax;
  final double employerMedicareTax;
  final double futaTax;
  final int taxYear;
  final DateTime createdAt;

  PayrollRecord({
    required this.id, required this.entityId, required this.employeeName,
    this.employeeSsnLast4, required this.payPeriodStart,
    required this.payPeriodEnd, this.grossWages = 0,
    this.federalWithholding = 0, this.socialSecurityWages = 0,
    this.socialSecurityTax = 0, this.medicareWages = 0, this.medicareTax = 0,
    this.stateWithholding = 0, this.employerSsTax = 0,
    this.employerMedicareTax = 0, this.futaTax = 0, required this.taxYear,
    DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  double get totalEmployerPayrollTax =>
      employerSsTax + employerMedicareTax + futaTax;

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'employee_name': employeeName,
    'employee_ssn_last4': employeeSsnLast4,
    'pay_period_start': payPeriodStart.toIso8601String(),
    'pay_period_end': payPeriodEnd.toIso8601String(),
    'gross_wages': grossWages, 'federal_withholding': federalWithholding,
    'social_security_wages': socialSecurityWages,
    'social_security_tax': socialSecurityTax,
    'medicare_wages': medicareWages, 'medicare_tax': medicareTax,
    'state_withholding': stateWithholding, 'employer_ss_tax': employerSsTax,
    'employer_medicare_tax': employerMedicareTax, 'futa_tax': futaTax,
    'tax_year': taxYear, 'created_at': createdAt.toIso8601String(),
  };

  factory PayrollRecord.fromJson(Map<String, dynamic> json) => PayrollRecord(
    id: json['id'], entityId: json['entity_id'],
    employeeName: json['employee_name'],
    employeeSsnLast4: json['employee_ssn_last4'],
    payPeriodStart: toDateTime(json['pay_period_start'])!,
    payPeriodEnd: toDateTime(json['pay_period_end'])!,
    grossWages: toDouble(json['gross_wages']),
    federalWithholding: toDouble(json['federal_withholding']),
    socialSecurityWages: toDouble(json['social_security_wages']),
    socialSecurityTax: toDouble(json['social_security_tax']),
    medicareWages: toDouble(json['medicare_wages']),
    medicareTax: toDouble(json['medicare_tax']),
    stateWithholding: toDouble(json['state_withholding']),
    employerSsTax: toDouble(json['employer_ss_tax']),
    employerMedicareTax: toDouble(json['employer_medicare_tax']),
    futaTax: toDouble(json['futa_tax']),
    taxYear: json['tax_year'],
  );
}
