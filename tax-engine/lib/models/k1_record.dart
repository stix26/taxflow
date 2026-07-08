import '../models/models.dart';

class K1Record {
  final String id;
  final String returnId;
  final String shareholderId;
  final int taxYear;
  final String k1Type;
  final String status;
  final Map<String, dynamic>? k1Json;
  final double ordinaryIncome;
  final double netRentalIncome;
  final double interestIncome;
  final double dividendIncome;
  final double royaltyIncome;
  final double netCapitalGain;
  final double charitableContributions;
  final double section179Deduction;
  final double otherDeductions;
  final DateTime createdAt;
  final DateTime updatedAt;

  K1Record({
    required this.id, required this.returnId, required this.shareholderId,
    required this.taxYear, this.k1Type = '1120s', this.status = 'draft',
    this.k1Json, this.ordinaryIncome = 0, this.netRentalIncome = 0,
    this.interestIncome = 0, this.dividendIncome = 0, this.royaltyIncome = 0,
    this.netCapitalGain = 0, this.charitableContributions = 0,
    this.section179Deduction = 0, this.otherDeductions = 0,
    DateTime? createdAt, DateTime? updatedAt,
  }) : createdAt = createdAt ?? DateTime.now(),
       updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'return_id': returnId, 'shareholder_id': shareholderId,
    'tax_year': taxYear, 'k1_type': k1Type, 'status': status,
    'k1_json': k1Json, 'ordinary_income': ordinaryIncome,
    'net_rental_income': netRentalIncome, 'interest_income': interestIncome,
    'dividend_income': dividendIncome, 'royalty_income': royaltyIncome,
    'net_capital_gain': netCapitalGain,
    'charitable_contributions': charitableContributions,
    'section_179_deduction': section179Deduction,
    'other_deductions': otherDeductions,
    'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  factory K1Record.fromJson(Map<String, dynamic> json) => K1Record(
    id: json['id'], returnId: json['return_id'],
    shareholderId: json['shareholder_id'], taxYear: json['tax_year'],
    k1Type: json['k1_type'] ?? '1120s', status: json['status'] ?? 'draft',
    k1Json: decodeJson(json['k1_json']),
    ordinaryIncome: toDouble(json['ordinary_income']),
    netRentalIncome: toDouble(json['net_rental_income']),
    interestIncome: toDouble(json['interest_income']),
    dividendIncome: toDouble(json['dividend_income']),
    royaltyIncome: toDouble(json['royalty_income']),
    netCapitalGain: toDouble(json['net_capital_gain']),
    charitableContributions: toDouble(json['charitable_contributions']),
    section179Deduction: toDouble(json['section_179_deduction']),
    otherDeductions: toDouble(json['other_deductions']),
  );
}
