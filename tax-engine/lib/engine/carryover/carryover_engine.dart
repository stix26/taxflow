import '../../models/models.dart';

class CarryoverEngine {
  static Future<List<CarryoverTracker>> processNolCarryover({
    required List<CarryoverTracker> existingCarryovers,
    required double currentYearIncome,
    required int currentTaxYear,
  }) async {
    final updated = <CarryoverTracker>[];
    if (currentYearIncome <= 0) return updated;
    var remainingIncome = currentYearIncome;
    final sortedCarryovers = List<CarryoverTracker>.from(existingCarryovers)
      ..sort((a, b) => a.taxYear.compareTo(b.taxYear));
    for (final carryover in sortedCarryovers) {
      if (remainingIncome <= 0) break;
      if (carryover.type != 'nol') continue;
      if (carryover.expirationYear != null && carryover.expirationYear! < currentTaxYear) continue;
      final usable = carryover.amountRemaining.clamp(0, remainingIncome);
      updated.add(CarryoverTracker(
        id: carryover.id, entityId: carryover.entityId,
        type: carryover.type, taxYear: carryover.taxYear,
        amountOriginated: carryover.amountOriginated,
        amountUsed: carryover.amountUsed + usable,
        amountRemaining: carryover.amountRemaining - usable,
        expirationYear: carryover.expirationYear,
      ));
      remainingIncome -= usable;
    }
    return updated;
  }

  static Future<List<CarryoverTracker>> processCapitalLossCarryover({
    required List<CarryoverTracker> existingCarryovers,
    required double currentYearCapitalGain,
    required int currentTaxYear,
  }) async {
    final updated = <CarryoverTracker>[];
    if (currentYearCapitalGain <= 0) return updated;
    var remainingGain = currentYearCapitalGain;
    final sorted = List<CarryoverTracker>.from(existingCarryovers)
      ..sort((a, b) => a.taxYear.compareTo(b.taxYear));
    for (final carryover in sorted) {
      if (remainingGain <= 0) break;
      if (carryover.type != 'capital_loss') continue;
      final usable = carryover.amountRemaining.clamp(0, remainingGain);
      updated.add(CarryoverTracker(
        id: carryover.id, entityId: carryover.entityId,
        type: carryover.type, taxYear: carryover.taxYear,
        amountOriginated: carryover.amountOriginated,
        amountUsed: carryover.amountUsed + usable,
        amountRemaining: carryover.amountRemaining - usable,
        expirationYear: carryover.expirationYear,
      ));
      remainingGain -= usable;
    }
    return updated;
  }

  static Future<List<CarryoverTracker>> processCharitableCarryover({
    required List<CarryoverTracker> existingCarryovers,
    required double currentYearCharitableLimit,
    required double currentYearContributions,
    required int currentTaxYear,
  }) async {
    final updated = <CarryoverTracker>[];
    if (currentYearCharitableLimit <= 0) return updated;
    var remainingLimit = currentYearCharitableLimit;
    final sorted = List<CarryoverTracker>.from(existingCarryovers)
      ..sort((a, b) => a.taxYear.compareTo(b.taxYear));
    for (final carryover in sorted) {
      if (remainingLimit <= 0) break;
      if (carryover.type != 'charitable') continue;
      if (carryover.expirationYear != null && carryover.expirationYear! < currentTaxYear) continue;
      final usable = carryover.amountRemaining.clamp(0, remainingLimit);
      updated.add(CarryoverTracker(
        id: carryover.id, entityId: carryover.entityId,
        type: carryover.type, taxYear: carryover.taxYear,
        amountOriginated: carryover.amountOriginated,
        amountUsed: carryover.amountUsed + usable,
        amountRemaining: carryover.amountRemaining - usable,
        expirationYear: carryover.expirationYear,
      ));
      remainingLimit -= usable;
    }
    return updated;
  }

  static CarryoverTracker createNolCarryover({
    required String entityId,
    required int lossTaxYear,
    required double lossAmount,
    int? expirationYear,
    double amountAlreadyUsed = 0,
  }) {
    final remaining = lossAmount - amountAlreadyUsed;
    return CarryoverTracker(
      id: '', entityId: entityId, type: 'nol',
      taxYear: lossTaxYear,
      amountOriginated: lossAmount,
      amountUsed: amountAlreadyUsed,
      amountRemaining: remaining,
      expirationYear: expirationYear ?? lossTaxYear + 20,
    );
  }

  static CarryoverTracker createCapitalLossCarryover({
    required String entityId,
    required int lossTaxYear,
    required double lossAmount,
  }) {
    return CarryoverTracker(
      id: '', entityId: entityId, type: 'capital_loss',
      taxYear: lossTaxYear,
      amountOriginated: lossAmount,
      amountRemaining: lossAmount,
      expirationYear: lossTaxYear + 5,
    );
  }

  static CarryoverTracker createCharitableCarryover({
    required String entityId,
    required int contributionTaxYear,
    required double excessContributions,
  }) {
    return CarryoverTracker(
      id: '', entityId: entityId, type: 'charitable',
      taxYear: contributionTaxYear,
      amountOriginated: excessContributions,
      amountRemaining: excessContributions,
      expirationYear: contributionTaxYear + 5,
    );
  }
}
