import 'entity_base.dart';
import '../../models/models.dart';

class SCorpEngine extends EntityEngine {
  final SCorpTaxResult _result;

  SCorpEngine(super.entity, super.taxYear) : _result = SCorpTaxResult();

  @override
  String get returnType => '1120s';

  @override
  Future<Map<String, double>> computeIncome(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final income = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      final cat = _categorizeAccount(entry.accountId);
      if (cat == 'revenue' && entry.balance > 0) {
        income[entry.accountId] = (income[entry.accountId] ?? 0) + entry.balance;
      }
    }
    final deprExpense = depr.fold(0.0, (sum, d) => sum + d.currentYearDepreciation);
    _result.depreciation = deprExpense;
    return income;
  }

  @override
  Future<Map<String, double>> computeDeductions(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final deductions = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      final cat = _categorizeAccount(entry.accountId);
      if ((cat == 'cogs' || cat == 'deduction') && entry.balance < 0) {
        deductions[entry.accountId] = (deductions[entry.accountId] ?? 0) + entry.balance.abs();
      }
    }
    final deprTotal = depr.fold(0.0, (sum, d) => sum + d.currentYearDepreciation);
    deductions['depreciation'] = (deductions['depreciation'] ?? 0) + deprTotal;
    _result.totalDeductions = deductions.values.fold(0.0, (a, b) => a + b);
    return deductions;
  }

  @override
  Future<Map<String, double>> computeCredits() async => <String, double>{};

  @override
  Future<Map<String, double>> computeTax() async {
    final builtInGainsTax = _result.taxableIncome > 0
        ? _result.taxableIncome * 0.21
        : 0.0;
    final excessNetPassiveIncomeTax = _computeExcessNetPassiveIncomeTax();
    return {
      'built_in_gains_tax': builtInGainsTax,
      'excess_net_passive_income_tax': excessNetPassiveIncomeTax,
    };
  }

  @override
  Future<double> computeTotalTax() async {
    final taxes = await computeTax();
    return taxes.values.fold<double>(0.0, (a, b) => a + b);
  }

  @override
  Future<TaxReturn> computeReturn(
    List<TrialBalanceEntry> tb,
    List<DepreciationSchedule> depr,
    List<CarryoverTracker> carryovers,
  ) async {
    final incomeMap = await computeIncome(tb, depr);
    final deductionMap = await computeDeductions(tb, depr);
    final totalGross = incomeMap.values.fold(0.0, (a, b) => a + b);
    _result.cogs = deductionMap.values.takeWhile((_) => true).fold(0.0, (a, b) => a + b);
    _result.totalDeductions = deductionMap.values.fold(0.0, (a, b) => a + b);
    _result.totalIncome = totalGross;
    _result.taxableIncome = totalGross - _result.totalDeductions;
    if (_result.taxableIncome < 0) _result.taxableIncome = 0;
    final taxMap = await computeTax();
    _result.totalTax = taxMap.values.fold(0.0, (a, b) => a + b);

    return TaxReturn(
      id: '', entityId: entity.id, taxYear: taxYear,
      returnType: returnType, status: 'computed',
      returnJson: {
        'income': incomeMap, 'deductions': deductionMap, 'taxes': taxMap,
        'ordinary_income': _result.taxableIncome,
        'total_income': _result.totalIncome,
        'total_deductions': _result.totalDeductions,
        'taxable_income': _result.taxableIncome,
        'total_tax': _result.totalTax,
        'passive_income': _result.passiveIncome,
        'built_in_gains_tax': taxMap['built_in_gains_tax'],
      },
      totalIncome: _result.totalIncome,
      totalDeductions: _result.totalDeductions,
      taxableIncome: _result.taxableIncome,
      totalTax: _result.totalTax,
    );
  }

  double _computeExcessNetPassiveIncomeTax() {
    if (_result.passiveIncome <= 0) return 0;
    if (_result.totalIncome <= 0) return 0;
    final passivePct = _result.passiveIncome / _result.totalIncome;
    if (passivePct <= 0.25) return 0;
    final excess = _result.passiveIncome - (_result.totalIncome * 0.25);
    return excess * 0.21;
  }

  String _categorizeAccount(String accountId) {
    final prefix = accountId.split('-').first;
    switch (prefix) {
      case '4': return 'revenue';
      case '5': return 'cogs';
      default: return 'deduction';
    }
  }
}

class SCorpTaxResult {
  double totalIncome = 0;
  double cogs = 0;
  double totalDeductions = 0;
  double taxableIncome = 0;
  double totalTax = 0;
  double depreciation = 0;
  double passiveIncome = 0;
}
