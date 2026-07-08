import 'entity_base.dart';
import '../../models/models.dart';

class SoleProprietorshipEngine extends EntityEngine {
  SoleProprietorshipEngine(super.entity, super.taxYear);

  @override
  String get returnType => '1040_sch_c';

  @override
  Future<Map<String, double>> computeIncome(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final income = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (entry.balance > 0 && entry.accountId.startsWith('4')) {
        income[entry.accountId] = (income[entry.accountId] ?? 0) + entry.balance;
      }
    }
    return income;
  }

  @override
  Future<Map<String, double>> computeDeductions(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final deductions = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (entry.balance < 0 && entry.accountId.startsWith('6')) {
        deductions[entry.accountId] = (deductions[entry.accountId] ?? 0) + entry.balance.abs();
      }
    }
    final deprTotal = depr.fold(0.0, (sum, d) => sum + d.currentYearDepreciation);
    deductions['depreciation'] = (deductions['depreciation'] ?? 0) + deprTotal;
    final seTax = _computeSelfEmploymentTax(tb);
    if (seTax > 0) deductions['self_employment_tax'] = seTax * 0.5;
    final qbiDeduction = _computeQBIDeduction(tb, depr, deprTotal);
    if (qbiDeduction > 0) deductions['qbi_deduction'] = qbiDeduction;
    return deductions;
  }

  @override
  Future<Map<String, double>> computeCredits() async => {};

  @override
  Future<Map<String, double>> computeTax() async => {};

  @override
  Future<double> computeTotalTax() async => 0;

  double _computeSelfEmploymentTax(List<TrialBalanceEntry> tb) {
    double netEarnings = 0;
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (entry.accountId.startsWith('4') && entry.balance > 0) {
        netEarnings += entry.balance;
      }
    }
    if (netEarnings <= 400) return 0;
    final seEarnings = netEarnings * 0.9235;
    final ssTax = (seEarnings.clamp(0, 176100)) * 0.124;
    final medicareTax = seEarnings * 0.029;
    return ssTax + medicareTax;
  }

  double _computeQBIDeduction(
    List<TrialBalanceEntry> tb,
    List<DepreciationSchedule> depr,
    double deprTotal,
  ) {
    double qbiIncome = 0;
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (entry.accountId.startsWith('4')) qbiIncome += entry.balance;
    }
    if (qbiIncome <= 0) return 0;
    return qbiIncome * 0.20;
  }
}
