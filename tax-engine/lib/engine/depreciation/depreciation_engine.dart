import 'macrs_tables.dart';
import '../../models/models.dart';

class DepreciationEngine {
  static const double section179Max2027 = 1290000;
  static const double section179Phaseout2027 = 3230000;

  static Future<DepreciationSchedule> computeYearlyDepreciation(
    DepreciationSchedule asset,
    int yearsInService,
  ) async {
    switch (asset.depreciationMethod) {
      case 'macrs':
        return _computeMacrs(asset, yearsInService);
      case 'straight_line':
        return _computeStraightLine(asset, yearsInService);
      case 'section_179':
        return _computeSection179Only(asset);
      case 'bonus':
        return _computeBonusOnly(asset);
      default:
        return asset;
    }
  }

  static Future<DepreciationSchedule> _computeMacrs(
    DepreciationSchedule asset, int yearsInService,
  ) async {
    final rates = MacrsTables.getRates(asset.macrsClass ?? '7_year');
    if (yearsInService >= rates.length) {
      return DepreciationSchedule(
        id: asset.id, entityId: asset.entityId,
        assetName: asset.assetName, assetCategory: asset.assetCategory,
        placedInService: asset.placedInService, costBasis: asset.costBasis,
        salvageValue: asset.salvageValue,
        usefulLifeYears: asset.usefulLifeYears,
        depreciationMethod: asset.depreciationMethod,
        macrsClass: asset.macrsClass,
        section179Amount: asset.section179Amount,
        bonusPct: asset.bonusPct,
        accumulatedDepreciation: asset.costBasis,
        currentYearDepreciation: 0,
        taxYear: asset.taxYear,
      );
    }
    final rate = rates[yearsInService] / 100;
    final remainingBasis = asset.costBasis - asset.accumulatedDepreciation;
    final deprAmount = remainingBasis * rate;
    return DepreciationSchedule(
      id: asset.id, entityId: asset.entityId,
      assetName: asset.assetName, assetCategory: asset.assetCategory,
      placedInService: asset.placedInService, costBasis: asset.costBasis,
      salvageValue: asset.salvageValue,
      usefulLifeYears: asset.usefulLifeYears,
      depreciationMethod: asset.depreciationMethod,
      macrsClass: asset.macrsClass,
      section179Amount: asset.section179Amount,
      bonusPct: asset.bonusPct,
      accumulatedDepreciation: asset.accumulatedDepreciation + deprAmount,
      currentYearDepreciation: deprAmount,
      taxYear: asset.taxYear,
    );
  }

  static Future<DepreciationSchedule> _computeStraightLine(
    DepreciationSchedule asset, int yearsInService,
  ) async {
    final life = asset.usefulLifeYears ?? 7;
    if (yearsInService >= life) {
      return DepreciationSchedule(
        id: asset.id, entityId: asset.entityId,
        assetName: asset.assetName, assetCategory: asset.assetCategory,
        placedInService: asset.placedInService, costBasis: asset.costBasis,
        salvageValue: asset.salvageValue,
        usefulLifeYears: asset.usefulLifeYears,
        depreciationMethod: asset.depreciationMethod,
        macrsClass: asset.macrsClass,
        section179Amount: asset.section179Amount,
        bonusPct: asset.bonusPct,
        accumulatedDepreciation: asset.costBasis,
        currentYearDepreciation: 0,
        taxYear: asset.taxYear,
      );
    }
    final depreciableBasis = asset.costBasis - asset.salvageValue;
    final annualDepr = depreciableBasis / life;
    return DepreciationSchedule(
      id: asset.id, entityId: asset.entityId,
      assetName: asset.assetName, assetCategory: asset.assetCategory,
      placedInService: asset.placedInService, costBasis: asset.costBasis,
      salvageValue: asset.salvageValue,
      usefulLifeYears: asset.usefulLifeYears,
      depreciationMethod: asset.depreciationMethod,
      macrsClass: asset.macrsClass,
      section179Amount: asset.section179Amount,
      bonusPct: asset.bonusPct,
      accumulatedDepreciation: asset.accumulatedDepreciation + annualDepr,
      currentYearDepreciation: annualDepr,
      taxYear: asset.taxYear,
    );
  }

  static Future<DepreciationSchedule> _computeSection179Only(
    DepreciationSchedule asset,
  ) async {
    final allowed179 = MacrsTables.computeSection179(
      asset.costBasis, asset.section179Amount,
      section179Phaseout2027, section179Max2027,
    );
    return DepreciationSchedule(
      id: asset.id, entityId: asset.entityId,
      assetName: asset.assetName, assetCategory: asset.assetCategory,
      placedInService: asset.placedInService, costBasis: asset.costBasis,
      salvageValue: asset.salvageValue,
      usefulLifeYears: asset.usefulLifeYears,
      depreciationMethod: asset.depreciationMethod,
      macrsClass: asset.macrsClass,
      section179Amount: asset.section179Amount,
      bonusPct: asset.bonusPct,
      accumulatedDepreciation: asset.accumulatedDepreciation + allowed179,
      currentYearDepreciation: allowed179,
      taxYear: asset.taxYear,
    );
  }

  static Future<DepreciationSchedule> _computeBonusOnly(
    DepreciationSchedule asset,
  ) async {
    final bonusAmount = MacrsTables.computeBonusDepreciation(
      asset.costBasis, asset.bonusPct > 0 ? asset.bonusPct / 100 : MacrsTables.bonusPct2027,
    );
    return DepreciationSchedule(
      id: asset.id, entityId: asset.entityId,
      assetName: asset.assetName, assetCategory: asset.assetCategory,
      placedInService: asset.placedInService, costBasis: asset.costBasis,
      salvageValue: asset.salvageValue,
      usefulLifeYears: asset.usefulLifeYears,
      depreciationMethod: asset.depreciationMethod,
      macrsClass: asset.macrsClass,
      section179Amount: asset.section179Amount,
      bonusPct: asset.bonusPct,
      accumulatedDepreciation: asset.accumulatedDepreciation + bonusAmount,
      currentYearDepreciation: bonusAmount,
      taxYear: asset.taxYear,
    );
  }

  static Future<List<DepreciationSchedule>> computeAll(
    List<DepreciationSchedule> assets, int currentYear,
  ) async {
    final results = <DepreciationSchedule>[];
    for (final asset in assets) {
      final yearsInService = currentYear - asset.placedInService.year;
      results.add(await computeYearlyDepreciation(asset, yearsInService));
    }
    return results;
  }
}
