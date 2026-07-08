import '../models/models.dart';

class DepreciationSchedule {
  final String id;
  final String entityId;
  final String assetName;
  final String assetCategory;
  final DateTime placedInService;
  final double costBasis;
  final double salvageValue;
  final int? usefulLifeYears;
  final String depreciationMethod;
  final String? macrsClass;
  final double section179Amount;
  final double bonusPct;
  final double accumulatedDepreciation;
  final double currentYearDepreciation;
  final int taxYear;
  final DateTime createdAt;
  final DateTime updatedAt;

  DepreciationSchedule({
    required this.id, required this.entityId, required this.assetName,
    required this.assetCategory, required this.placedInService,
    required this.costBasis, this.salvageValue = 0, this.usefulLifeYears,
    required this.depreciationMethod, this.macrsClass,
    this.section179Amount = 0, this.bonusPct = 0,
    this.accumulatedDepreciation = 0, this.currentYearDepreciation = 0,
    required this.taxYear, DateTime? createdAt, DateTime? updatedAt,
  }) : createdAt = createdAt ?? DateTime.now(),
       updatedAt = updatedAt ?? DateTime.now();

  double get netBookValue => costBasis - accumulatedDepreciation;

  Map<String, dynamic> toJson() => {
    'id': id, 'entity_id': entityId, 'asset_name': assetName,
    'asset_category': assetCategory,
    'placed_in_service': placedInService.toIso8601String(),
    'cost_basis': costBasis, 'salvage_value': salvageValue,
    'useful_life_years': usefulLifeYears,
    'depreciation_method': depreciationMethod, 'macrs_class': macrsClass,
    'section_179_amount': section179Amount, 'bonus_pct': bonusPct,
    'accumulated_depreciation': accumulatedDepreciation,
    'current_year_depreciation': currentYearDepreciation,
    'tax_year': taxYear, 'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };

  factory DepreciationSchedule.fromJson(Map<String, dynamic> json) => DepreciationSchedule(
    id: json['id'], entityId: json['entity_id'], assetName: json['asset_name'],
    assetCategory: json['asset_category'],
    placedInService: toDateTime(json['placed_in_service'])!,
    costBasis: toDouble(json['cost_basis']),
    salvageValue: toDouble(json['salvage_value']),
    usefulLifeYears: json['useful_life_years'],
    depreciationMethod: json['depreciation_method'],
    macrsClass: json['macrs_class'],
    section179Amount: toDouble(json['section_179_amount']),
    bonusPct: toDouble(json['bonus_pct']),
    accumulatedDepreciation: toDouble(json['accumulated_depreciation']),
    currentYearDepreciation: toDouble(json['current_year_depreciation']),
    taxYear: json['tax_year'],
  );
}
