import '../models/models.dart';

class TaxReturn {
  final String id;
  final String entityId;
  final int taxYear;
  final String returnType;
  final String status;
  final Map<String, dynamic>? returnJson;
  final double totalIncome;
  final double totalDeductions;
  final double taxableIncome;
  final double totalTax;
  final double totalPayments;
  final double refundOrOwing;
  final String? preparerNotes;
  final DateTime? filedDate;
  final DateTime createdAt;
  final DateTime updatedAt;

  TaxReturn({
    required this.id, required this.entityId, required this.taxYear,
    required this.returnType, this.status = 'draft', this.returnJson,
    this.totalIncome = 0, this.totalDeductions = 0, this.taxableIncome = 0,
    this.totalTax = 0, this.totalPayments = 0, this.refundOrOwing = 0,
    this.preparerNotes, this.filedDate, DateTime? createdAt, DateTime? updatedAt,
  }) : createdAt = createdAt ?? DateTime.now(),
       updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'tax_year': taxYear,
    'return_type': returnType, 'status': status,
    'return_json': returnJson, 'total_income': totalIncome,
    'total_deductions': totalDeductions, 'taxable_income': taxableIncome,
    'total_tax': totalTax, 'total_payments': totalPayments,
    'refund_or_owing': refundOrOwing, 'preparer_notes': preparerNotes,
    'filed_date': filedDate?.toIso8601String(),
    'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  factory TaxReturn.fromJson(Map<String, dynamic> json) => TaxReturn(
    id: json['id'], entityId: json['entity_id'], taxYear: json['tax_year'],
    returnType: json['return_type'], status: json['status'] ?? 'draft',
    returnJson: decodeJson(json['return_json']),
    totalIncome: toDouble(json['total_income']),
    totalDeductions: toDouble(json['total_deductions']),
    taxableIncome: toDouble(json['taxable_income']),
    totalTax: toDouble(json['total_tax']),
    totalPayments: toDouble(json['total_payments']),
    refundOrOwing: toDouble(json['refund_or_owing']),
    preparerNotes: json['preparer_notes'],
    filedDate: toDateTime(json['filed_date']),
  );
}
