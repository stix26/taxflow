import '../models/models.dart';

class Shareholder {
  final String id;
  final String entityId;
  final String? userId;
  final String name;
  final String? ssnLast4;
  final double ownershipPct;
  final int sharesOwned;
  final String shareType;
  final String? addressLine1;
  final String? addressLine2;
  final String? city;
  final String? stateCode;
  final String? zip;
  final bool isForeign;
  final String citizenshipCountry;
  final double stockBasis;
  final double debtBasis;
  final double priorYearAccumulatedEarnings;
  final DateTime createdAt;
  final DateTime updatedAt;

  Shareholder({
    required this.id,
    required this.entityId,
    this.userId,
    required this.name,
    this.ssnLast4,
    this.ownershipPct = 0,
    this.sharesOwned = 0,
    this.shareType = 'common',
    this.addressLine1, this.addressLine2, this.city, this.stateCode, this.zip,
    this.isForeign = false, this.citizenshipCountry = 'US',
    this.stockBasis = 0, this.debtBasis = 0, this.priorYearAccumulatedEarnings = 0,
    DateTime? createdAt, DateTime? updatedAt,
  }) : createdAt = createdAt ?? DateTime.now(),
       updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'user_id': userId, 'name': name,
    'ssn_last4': ssnLast4, 'ownership_pct': ownershipPct,
    'shares_owned': sharesOwned, 'share_type': shareType,
    'address_line1': addressLine1, 'address_line2': addressLine2,
    'city': city, 'state_code': stateCode, 'zip': zip,
    'is_foreign': isForeign, 'citizenship_country': citizenshipCountry,
    'stock_basis': stockBasis, 'debt_basis': debtBasis,
    'prior_year_accumulated_earnings': priorYearAccumulatedEarnings,
    'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  factory Shareholder.fromJson(Map<String, dynamic> json) => Shareholder(
    id: json['id'], entityId: json['entity_id'], userId: json['user_id'],
    name: json['name'], ssnLast4: json['ssn_last4'],
    ownershipPct: toDouble(json['ownership_pct']),
    sharesOwned: json['shares_owned'] ?? 0,
    shareType: json['share_type'] ?? 'common',
    addressLine1: json['address_line1'], addressLine2: json['address_line2'],
    city: json['city'], stateCode: json['state_code'], zip: json['zip'],
    isForeign: json['is_foreign'] ?? false,
    citizenshipCountry: json['citizenship_country'] ?? 'US',
    stockBasis: toDouble(json['stock_basis']),
    debtBasis: toDouble(json['debt_basis']),
    priorYearAccumulatedEarnings: toDouble(json['prior_year_accumulated_earnings']),
  );
}
