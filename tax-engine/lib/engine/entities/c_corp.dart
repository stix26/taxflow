import 'entity_base.dart';
import '../../models/models.dart';

class CCorpEngine extends EntityEngine {
  CCorpEngine(super.entity, super.taxYear);

  @override
  String get returnType => '1120';

  static const _corpTateBrackets = [
    (0, 50000, 0.15),
    (50000, 75000, 0.25),
    (75000, 100000, 0.34),
    (100000, 335000, 0.39),
    (335000, 10000000, 0.34),
    (10000000, 15000000, 0.35),
    (15000000, 18333333, 0.38),
    (18333333, double.infinity, 0.35),
  ];

  @override
  Future<Map<String, double>> computeIncome(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final income = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (_isRevenue(entry.accountId) && entry.balance > 0) {
        income[entry.accountId] = (income[entry.accountId] ?? 0) + entry.balance;
      }
    }
    return income;
  }

  @override
  Future<Map<String, double>> computeDeductions(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final deductions = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      if ((_isCogs(entry.accountId) || _isExpense(entry.accountId)) && entry.balance < 0) {
        deductions[entry.accountId] = (deductions[entry.accountId] ?? 0) + entry.balance.abs();
      }
    }
    final deprTotal = depr.fold(0.0, (sum, d) => sum + d.currentYearDepreciation);
    deductions['depreciation'] = (deductions['depreciation'] ?? 0) + deprTotal;
    final drd = _computeDividendsReceivedDeduction(tb);
    if (drd > 0) deductions['dividends_received'] = drd;
    return deductions;
  }

  @override
  Future<Map<String, double>> computeCredits() async => {};

  @override
  Future<Map<String, double>> computeTax() async {
    return {};
  }

    @override
  Future<TaxReturn> computeReturn(
    List<TrialBalanceEntry> tb,
    List<DepreciationSchedule> depr,
    List<CarryoverTracker> carryovers,
  ) async {
    final incomeMap = await computeIncome(tb, depr);
    final deductionMap = await computeDeductions(tb, depr);
    final totalIncome = incomeMap.values.fold(0.0, (a, b) => a + b);
    final totalDeductions = deductionMap.values.fold(0.0, (a, b) => a + b);
    final taxableIncome = ((totalIncome - totalDeductions).clamp(0, double.infinity) as num).toDouble();
    final totalTax = _computeProgressiveTax(taxableIncome);
    final credits = await computeCredits();
    final totalCredits = credits.values.fold(0.0, (a, b) => a + b);
    final taxAfterCredits = ((totalTax - totalCredits).clamp(0, double.infinity) as num).toDouble();
    return TaxReturn(
      id: '', entityId: entity.id, taxYear: taxYear,
      returnType: returnType, status: 'computed',
      returnJson: {
        'income': incomeMap, 'deductions': deductionMap,
        'credits': credits, 'taxable_income': taxableIncome,
        'total_tax': taxAfterCredits,
        'total_income': totalIncome, 'total_deductions': totalDeductions,
      },
      totalIncome: totalIncome, totalDeductions: totalDeductions,
      taxableIncome: taxableIncome, totalTax: taxAfterCredits,
    );
  }

  @override
  Future<double> computeTotalTax() async {
    return 0;
  }

  double _computeProgressiveTax(double taxableIncome) {
    double tax = 0;
    double remaining = taxableIncome;
    for (final bracket in _corpTateBrackets) {
      if (remaining <= 0) break;
      final taxableInBracket = (bracket.$2 - bracket.$1).clamp(0, remaining);
      tax += taxableInBracket * bracket.$3;
      remaining -= taxableInBracket;
    }
    return tax;
  }

  double _computeDividendsReceivedDeduction(List<TrialBalanceEntry> tb) {
    double dividendsReceived = 0;
    for (final entry in tb) {
      if (_isDividendIncome(entry.accountId)) {
        dividendsReceived += entry.balance.abs();
      }
    }
    if (dividendsReceived <= 0) return 0;
    final ownershipPct = 0.20;
    if (ownershipPct < 0.20) return dividendsReceived * 0.50;
    if (ownershipPct < 0.80) return dividendsReceived * 0.65;
    return dividendsReceived * 1.0;
  }

  bool _isRevenue(String id) => id.startsWith('4');
  bool _isCogs(String id) => id.startsWith('5');
  bool _isExpense(String id) => id.startsWith('6');
  bool _isDividendIncome(String id) => id.contains('dividend');
}
