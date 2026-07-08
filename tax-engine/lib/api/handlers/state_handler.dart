import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/state/apportionment_engine.dart';
import '../models/responses.dart';

class StateHandler {
  final _uuid = Uuid();

  Future<Response> computeApportionment(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final taxYear = body['tax_year'] as int? ?? DateTime.now().year;
    final states = (body['states'] as List).cast<String>();
    final result = await ApportionmentEngine.computeMultiState(
      entityId: entityId, taxYear: taxYear,
      states: states,
      stateSalesMap: Map.fromEntries(states.map((s) => MapEntry(s, (body['sales_$s'] as num?)?.toDouble() ?? 0))),
      totalSales: (body['total_sales'] as num).toDouble(),
      statePropertyMap: Map.fromEntries(states.map((s) => MapEntry(s, (body['property_$s'] as num?)?.toDouble() ?? 0))),
      totalProperty: (body['total_property'] as num).toDouble(),
      statePayrollMap: Map.fromEntries(states.map((s) => MapEntry(s, (body['payroll_$s'] as num?)?.toDouble() ?? 0))),
      totalPayroll: (body['total_payroll'] as num).toDouble(),
      totalTaxableIncome: (body['total_taxable_income'] as num).toDouble(),
    );
    for (final app in result) {
      final appWithId = StateApportionment(
        id: _uuid.v4(),
        entityId: app.entityId,
        taxYear: app.taxYear,
        state: app.state,
        salesFactor: app.salesFactor,
        propertyFactor: app.propertyFactor,
        payrollFactor: app.payrollFactor,
        apportionmentPct: app.apportionmentPct,
        stateTaxableIncome: app.stateTaxableIncome,
        stateTaxRate: app.stateTaxRate,
        stateTaxDue: app.stateTaxDue,
      );
      await db.execute(
        '''INSERT INTO state_apportionment
           (id, entity_id, tax_year, state, sales_factor, property_factor, payroll_factor,
            apportionment_pct, state_taxable_income, state_tax_rate, state_tax_due)
           VALUES (@id, @entity_id, @tax_year, @state, @sales_factor, @property_factor, @payroll_factor,
            @apportionment_pct, @state_taxable_income, @state_tax_rate, @state_tax_due)
           ON CONFLICT (entity_id, tax_year, state) DO UPDATE SET
            sales_factor = EXCLUDED.sales_factor, property_factor = EXCLUDED.property_factor,
            payroll_factor = EXCLUDED.payroll_factor, apportionment_pct = EXCLUDED.apportionment_pct,
            state_taxable_income = EXCLUDED.state_taxable_income, state_tax_rate = EXCLUDED.state_tax_rate,
            state_tax_due = EXCLUDED.state_tax_due''',
        appWithId.toJson(),
      );
    }
    return Response.ok(
      ApiResponse(data: result.map((a) => a.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> list(Request req, String entityId) async {
    final taxYear = int.tryParse(req.url.queryParameters['tax_year'] ?? '') ?? DateTime.now().year;
    final result = await db.query(
      'SELECT * FROM state_apportionment WHERE entity_id = @eid AND tax_year = @year ORDER BY state',
      {'eid': entityId, 'year': taxYear},
    );
    final apps = result.map((r) => StateApportionment.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: apps.map((a) => a.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
