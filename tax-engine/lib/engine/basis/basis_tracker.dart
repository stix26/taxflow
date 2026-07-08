import '../../models/models.dart';

class BasisTracker {
  static Future<Shareholder> computeStockBasis(
    Shareholder shareholder,
    double ordinaryIncome,
    double distributions,
    double nondeductibleExpenses,
  ) async {
    var stockBasis = shareholder.stockBasis;
    final debtBasis = shareholder.debtBasis;
    stockBasis += ordinaryIncome;
    stockBasis -= distributions;
    stockBasis -= nondeductibleExpenses;
    if (stockBasis < 0) {
      stockBasis = 0;
    }
    return Shareholder(
      id: shareholder.id, entityId: shareholder.entityId,
      userId: shareholder.userId, name: shareholder.name,
      ssnLast4: shareholder.ssnLast4,
      ownershipPct: shareholder.ownershipPct,
      sharesOwned: shareholder.sharesOwned,
      shareType: shareholder.shareType,
      stockBasis: stockBasis, debtBasis: debtBasis,
      priorYearAccumulatedEarnings: shareholder.priorYearAccumulatedEarnings,
    );
  }

  static Future<Shareholder> computeDebtBasis(
    Shareholder shareholder,
    double debtPrincipalPayments,
    double debtAdvances,
  ) async {
    var debtBasis = shareholder.debtBasis;
    if (shareholder.stockBasis <= 0) {
      debtBasis += debtAdvances;
      debtBasis -= debtPrincipalPayments;
    }
    return Shareholder(
      id: shareholder.id, entityId: shareholder.entityId,
      userId: shareholder.userId, name: shareholder.name,
      ssnLast4: shareholder.ssnLast4,
      ownershipPct: shareholder.ownershipPct,
      sharesOwned: shareholder.sharesOwned,
      shareType: shareholder.shareType,
      stockBasis: shareholder.stockBasis,
      debtBasis: debtBasis < 0 ? 0 : debtBasis,
      priorYearAccumulatedEarnings: shareholder.priorYearAccumulatedEarnings,
    );
  }

  static Future<Shareholder> computeBasisAfterLoss(
    Shareholder shareholder,
    double lossAmount,
  ) async {
    var stockBasis = shareholder.stockBasis;
    var debtBasis = shareholder.debtBasis;
    var remainingLoss = lossAmount;
    if (stockBasis >= remainingLoss) {
      stockBasis -= remainingLoss;
      remainingLoss = 0;
    } else {
      remainingLoss -= stockBasis;
      stockBasis = 0;
      debtBasis -= remainingLoss;
      if (debtBasis < 0) debtBasis = 0;
    }
    return Shareholder(
      id: shareholder.id, entityId: shareholder.entityId,
      userId: shareholder.userId, name: shareholder.name,
      ssnLast4: shareholder.ssnLast4,
      ownershipPct: shareholder.ownershipPct,
      sharesOwned: shareholder.sharesOwned,
      shareType: shareholder.shareType,
      stockBasis: stockBasis, debtBasis: debtBasis,
      priorYearAccumulatedEarnings: shareholder.priorYearAccumulatedEarnings,
    );
  }

  static Future<List<Shareholder>> computeYearEndBasis({
    required List<Shareholder> shareholders,
    required Map<String, double> ordinaryIncomeAlloc,
    required Map<String, double> distributionsAlloc,
    required Map<String, double> lossAlloc,
    required Map<String, double> nondeductibleAlloc,
    required Map<String, double> debtAdvancesAlloc,
    required Map<String, double> debtPaymentsAlloc,
  }) async {
    final results = <Shareholder>[];
    for (final sh in shareholders) {
      var updated = sh;
      updated = await computeStockBasis(
        updated,
        ordinaryIncomeAlloc[sh.id] ?? 0,
        distributionsAlloc[sh.id] ?? 0,
        nondeductibleAlloc[sh.id] ?? 0,
      );
      updated = await computeDebtBasis(
        updated,
        debtPaymentsAlloc[sh.id] ?? 0,
        debtAdvancesAlloc[sh.id] ?? 0,
      );
      final loss = lossAlloc[sh.id] ?? 0;
      if (loss > 0) {
        updated = await computeBasisAfterLoss(updated, loss);
      }
      results.add(updated);
    }
    return results;
  }

  static double computeBasisLimit(double stockBasis, double debtBasis) {
    return stockBasis + debtBasis;
  }
}
