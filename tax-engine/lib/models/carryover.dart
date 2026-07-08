import '../models/models.dart';

class CarryoverTracker {
  final String id;
  final String entityId;
  final String type;
  final int taxYear;
  final double amountOriginated;
  final double amountUsed;
  final double amountRemaining;
  final int? expirationYear;
  final DateTime createdAt;

  CarryoverTracker({
    required this.id, required this.entityId, required this.type,
    required this.taxYear, required this.amountOriginated,
    this.amountUsed = 0, required this.amountRemaining,
    this.expirationYear, DateTime? createdAt,
  }) : createdAt = createdAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'type': type, 'tax_year': taxYear,
    'amount_originated': amountOriginated, 'amount_used': amountUsed,
    'amount_remaining': amountRemaining,
    'expiration_year': expirationYear,
    'created_at': createdAt.toIso8601String(),
  };

  factory CarryoverTracker.fromJson(Map<String, dynamic> json) => CarryoverTracker(
    id: json['id'], entityId: json['entity_id'], type: json['type'],
    taxYear: json['tax_year'],
    amountOriginated: toDouble(json['amount_originated']),
    amountUsed: toDouble(json['amount_used']),
    amountRemaining: toDouble(json['amount_remaining']),
    expirationYear: json['expiration_year'],
  );
}
