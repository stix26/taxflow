import '../../models/models.dart';
import 'state_rates.dart';

class ApportionmentEngine {
  static Future<StateApportionment> computeSingleState({
    required String entityId,
    required int taxYear,
    required String state,
    required double stateSales,
    required double totalSales,
    required double stateProperty,
    required double totalProperty,
    required double statePayroll,
    required double totalPayroll,
    required double totalTaxableIncome,
    String apportionmentMethod = 'double_weighted_sales',
  }) async {
    final salesFactor = totalSales > 0 ? stateSales / totalSales : 0.0;
    final propertyFactor = totalProperty > 0 ? stateProperty / totalProperty : 0.0;
    final payrollFactor = totalPayroll > 0 ? statePayroll / totalPayroll : 0.0;
    double apportionmentPct;
    switch (apportionmentMethod) {
      case 'single_sales':
        apportionmentPct = salesFactor;
      case 'double_weighted_sales':
        apportionmentPct = (salesFactor * 2 + propertyFactor + payrollFactor) / 4;
      case 'three_factor_equal':
        apportionmentPct = (salesFactor + propertyFactor + payrollFactor) / 3;
      default:
        apportionmentPct = salesFactor;
    }
    final stateTaxableIncome = totalTaxableIncome * apportionmentPct;
    final stateRate = StateRates.getRate(state);
    final stateTaxDue = stateTaxableIncome * stateRate;
    return StateApportionment(
      id: '',
      entityId: entityId,
      taxYear: taxYear,
      state: state,
      salesFactor: double.parse(salesFactor.toStringAsFixed(5)),
      propertyFactor: double.parse(propertyFactor.toStringAsFixed(5)),
      payrollFactor: double.parse(payrollFactor.toStringAsFixed(5)),
      apportionmentPct: double.parse(apportionmentPct.toStringAsFixed(5)),
      stateTaxableIncome: double.parse(stateTaxableIncome.toStringAsFixed(2)),
      stateTaxRate: stateRate,
      stateTaxDue: double.parse(stateTaxDue.toStringAsFixed(2)),
    );
  }

  static Future<List<StateApportionment>> computeMultiState({
    required String entityId,
    required int taxYear,
    required List<String> states,
    required Map<String, double> stateSalesMap,
    required double totalSales,
    required Map<String, double> statePropertyMap,
    required double totalProperty,
    required Map<String, double> statePayrollMap,
    required double totalPayroll,
    required double totalTaxableIncome,
    String apportionmentMethod = 'double_weighted_sales',
  }) async {
    final results = <StateApportionment>[];
    for (final state in states) {
      final result = await computeSingleState(
        entityId: entityId,
        taxYear: taxYear,
        state: state,
        stateSales: stateSalesMap[state] ?? 0,
        totalSales: totalSales,
        stateProperty: statePropertyMap[state] ?? 0,
        totalProperty: totalProperty,
        statePayroll: statePayrollMap[state] ?? 0,
        totalPayroll: totalPayroll,
        totalTaxableIncome: totalTaxableIncome,
        apportionmentMethod: apportionmentMethod,
      );
      results.add(result);
    }
    return results;
  }
}
