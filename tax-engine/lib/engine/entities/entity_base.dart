import '../../models/models.dart';

abstract class EntityEngine {
  final Entity entity;
  final int taxYear;

  EntityEngine(this.entity, this.taxYear);

  String get returnType;

  Future<Map<String, double>> computeIncome(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr);
  Future<Map<String, double>> computeDeductions(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr);
  Future<Map<String, double>> computeCredits();
  Future<Map<String, double>> computeTax();
  Future<double> computeTotalTax();

  Future<List<CarryoverTracker>> applyCarryovers(List<CarryoverTracker> carryovers) async {
    return carryovers;
  }

  Future<TaxReturn> computeReturn(
    List<TrialBalanceEntry> tb,
    List<DepreciationSchedule> depr,
    List<CarryoverTracker> carryovers,
  ) async {
    final income = await computeIncome(tb, depr);
    final deductions = await computeDeductions(tb, depr);
    final totalIncome = income.values.fold(0.0, (a, b) => a + b);
    final totalDeductions = deductions.values.fold(0.0, (a, b) => a + b);
    final taxableIncome = totalIncome - totalDeductions;
    final totalTax = await computeTotalTax();
    final credits = await computeCredits();
    final totalCredits = credits.values.fold(0.0, (a, b) => a + b);
    final taxAfterCredits = totalTax - totalCredits;
    final updatedCarryovers = await applyCarryovers(carryovers);

    return TaxReturn(
      id: '', entityId: entity.id, taxYear: taxYear,
      returnType: returnType, status: 'computed',
      returnJson: {
        'income': income, 'deductions': deductions,
        'credits': credits, 'taxable_income': taxableIncome,
        'total_tax': taxAfterCredits > 0 ? taxAfterCredits : 0,
        'carryovers_applied': updatedCarryovers.map((c) => c.toJson()).toList(),
      },
      totalIncome: totalIncome, totalDeductions: totalDeductions,
      taxableIncome: taxableIncome > 0 ? taxableIncome : 0,
      totalTax: taxAfterCredits > 0 ? taxAfterCredits : 0,
    );
  }
}
