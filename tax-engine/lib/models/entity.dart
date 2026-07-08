import '../models/models.dart';

class Entity {
  final String id;
  final String orgId;
  final String name;
  final String ein;
  final String entityType;
  final String fiscalYearEnd;
  final String state;
  final String? addressLine1;
  final String? addressLine2;
  final String? city;
  final String? stateCode;
  final String? zip;
  final String? phone;
  final String? email;
  final DateTime? dateFormed;
  final String accountingMethod;
  final bool isActive;
  final String? naicsCode;
  final DateTime createdAt;
  final DateTime updatedAt;

  Entity({
    required this.id,
    required this.orgId,
    required this.name,
    required this.ein,
    required this.entityType,
    this.fiscalYearEnd = '12-31',
    this.state = 'IL',
    this.addressLine1,
    this.addressLine2,
    this.city,
    this.stateCode,
    this.zip,
    this.phone,
    this.email,
    this.dateFormed,
    this.accountingMethod = 'accrual',
    this.isActive = true,
    this.naicsCode,
    DateTime? createdAt,
    DateTime? updatedAt,
  })  : createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'org_id': orgId, 'name': name, 'ein': ein,
    'entity_type': entityType, 'fiscal_year_end': fiscalYearEnd,
    'state': state, 'address_line1': addressLine1,
    'address_line2': addressLine2, 'city': city,
    'state_code': stateCode, 'zip': zip, 'phone': phone,
    'email': email, 'date_formed': dateFormed?.toIso8601String(),
    'accounting_method': accountingMethod, 'is_active': isActive,
    'naics_code': naicsCode,
    'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  factory Entity.fromJson(Map<String, dynamic> json) => Entity(
    id: json['id'], orgId: json['org_id'], name: json['name'],
    ein: json['ein'], entityType: json['entity_type'],
    fiscalYearEnd: json['fiscal_year_end'] ?? '12-31',
    state: json['state'] ?? 'IL',
    addressLine1: json['address_line1'], addressLine2: json['address_line2'],
    city: json['city'], stateCode: json['state_code'], zip: json['zip'],
    phone: json['phone'], email: json['email'],
    dateFormed: toDateTime(json['date_formed']),
    accountingMethod: json['accounting_method'] ?? 'accrual',
    isActive: json['is_active'] ?? true, naicsCode: json['naics_code'],
  );
}
