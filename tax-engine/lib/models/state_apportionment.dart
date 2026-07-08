import '../models/models.dart';

class StateApportionment {
  final String id;
  final String entityId;
  final int taxYear;
  final String state;
  final double salesFactor;
  final double propertyFactor;
  final double payrollFactor;
  final double apportionmentPct;
  final double stateTaxableIncome;
  final double stateTaxRate;
  final double stateTaxDue;
  final DateTime createdAt;

  StateApportionment({
    required this.id, required this.entityId, required this.taxYear,
    required this.state, this.salesFactor = 0, this.propertyFactor = 0,
    this.payrollFactor = 0, this.apportionmentPct = 0,
    this.stateTaxableIncome = 0, this.stateTaxRate = 0,
    this.stateTaxDue = 0, DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'tax_year': taxYear, 'state': state,
    'sales_factor': salesFactor, 'property_factor': propertyFactor,
    'payroll_factor': payrollFactor, 'apportionment_pct': apportionmentPct,
    'state_taxable_income': stateTaxableIncome,
    'state_tax_rate': stateTaxRate, 'state_tax_due': stateTaxDue,
    'created_at': createdAt.toIso8601String(),
  };

  factory StateApportionment.fromJson(Map<String, dynamic> json) => StateApportionment(
    id: json['id'], entityId: json['entity_id'], taxYear: json['tax_year'],
    state: json['state'],
    salesFactor: toDouble(json['sales_factor']),
    propertyFactor: toDouble(json['property_factor']),
    payrollFactor: toDouble(json['payroll_factor']),
    apportionmentPct: toDouble(json['apportionment_pct']),
    stateTaxableIncome: toDouble(json['state_taxable_income']),
    stateTaxRate: toDouble(json['state_tax_rate']),
    stateTaxDue: toDouble(json['state_tax_due']),
  );
}
