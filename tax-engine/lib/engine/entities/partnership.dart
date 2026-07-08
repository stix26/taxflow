import 'entity_base.dart';
import '../../models/models.dart';

class PartnershipEngine extends EntityEngine {
  PartnershipEngine(super.entity, super.taxYear);

  @override
  String get returnType => '1065';

  @override
  Future<Map<String, double>> computeIncome(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final income = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (entry.balance > 0 && _isIncome(entry.accountId)) {
        income[entry.accountId] = (income[entry.accountId] ?? 0) + entry.balance;
      }
    }
    return income;
  }

  @override
  Future<Map<String, double>> computeDeductions(List<TrialBalanceEntry> tb, List<DepreciationSchedule> depr) async {
    final deductions = <String, double>{};
    for (final entry in tb.where((e) => e.period == 'end')) {
      if (entry.balance < 0 && (_isExpense(entry.accountId) || _isCogs(entry.accountId))) {
        deductions[entry.accountId] = (deductions[entry.accountId] ?? 0) + entry.balance.abs();
      }
    }
    final deprTotal = depr.fold(0.0, (sum, d) => sum + d.currentYearDepreciation);
    deductions['depreciation'] = (deductions['depreciation'] ?? 0) + deprTotal;
    return deductions;
  }

  @override
  Future<Map<String, double>> computeCredits() async => {};

  @override
  Future<Map<String, double>> computeTax() async => {};

  @override
  Future<double> computeTotalTax() async => 0;

  Future<List<Shareholder>> allocateIncome(
    List<Shareholder> partners, double ordinaryIncome,
  ) async {
    return partners.map((p) {
      final alloc = ordinaryIncome * (p.ownershipPct / 100);
      return Shareholder(
        id: p.id, entityId: p.entityId, userId: p.userId,
        name: p.name, ownershipPct: p.ownershipPct,
        sharesOwned: p.sharesOwned, shareType: p.shareType,
        stockBasis: p.stockBasis + alloc,
        debtBasis: p.debtBasis,
        priorYearAccumulatedEarnings: p.priorYearAccumulatedEarnings,
      );
    }).toList();
  }

  bool _isIncome(String id) => id.startsWith('4');
  bool _isCogs(String id) => id.startsWith('5');
  bool _isExpense(String id) => id.startsWith('6');
}
