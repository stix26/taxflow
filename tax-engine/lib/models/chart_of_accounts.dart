import '../models/models.dart';

class ChartOfAccounts {
  final String id;
  final String entityId;
  final String accountNumber;
  final String accountName;
  final String accountType;
  final String? taxLineCode;
  final String? taxLineDescription;
  final bool isActive;
  final DateTime createdAt;

  ChartOfAccounts({
    required this.id,
    required this.entityId,
    required this.accountNumber,
    required this.accountName,
    required this.accountType,
    this.taxLineCode,
    this.taxLineDescription,
    this.isActive = true,
    DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'account_number': accountNumber,
    'account_name': accountName, 'account_type': accountType,
    'tax_line_code': taxLineCode, 'tax_line_description': taxLineDescription,
    'is_active': isActive, 'created_at': createdAt.toIso8601String(),
  };

  factory ChartOfAccounts.fromJson(Map<String, dynamic> json) => ChartOfAccounts(
    id: json['id'], entityId: json['entity_id'],
    accountNumber: json['account_number'], accountName: json['account_name'],
    accountType: json['account_type'], taxLineCode: json['tax_line_code'],
    taxLineDescription: json['tax_line_description'],
    isActive: json['is_active'] ?? true,
  );
}

class TrialBalanceEntry {
  final String id;
  final String entityId;
  final String accountId;
  final int taxYear;
  final String period;
  final double debit;
  final double credit;
  final DateTime createdAt;

  TrialBalanceEntry({
    required this.id, required this.entityId, required this.accountId,
    required this.taxYear, required this.period,
    this.debit = 0, this.credit = 0, DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  double get balance => debit - credit;

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'account_id': accountId,
    'tax_year': taxYear, 'period': period,
    'debit': debit, 'credit': credit,
    'created_at': createdAt.toIso8601String(),
  };

  factory TrialBalanceEntry.fromJson(Map<String, dynamic> json) => TrialBalanceEntry(
    id: json['id'], entityId: json['entity_id'], accountId: json['account_id'],
    taxYear: json['tax_year'], period: json['period'],
    debit: toDouble(json['debit']),
    credit: toDouble(json['credit']),
  );
}
