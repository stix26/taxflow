import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/payroll/payroll_engine.dart';
import '../models/responses.dart';

class PayrollHandler {
  final _uuid = Uuid();

  Future<Response> list(Request req, String entityId) async {
    final params = req.url.queryParameters;
    final taxYear = int.tryParse(params['tax_year'] ?? '') ?? DateTime.now().year;
    final result = await db.query(
      'SELECT * FROM payroll_records WHERE entity_id = @eid AND tax_year = @year ORDER BY pay_period_start DESC',
      {'eid': entityId, 'year': taxYear},
    );
    final records = result.map((r) => PayrollRecord.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: records.map((r) => r.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> create(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final record = PayrollRecord(
      id: _uuid.v4(), entityId: entityId,
      employeeName: body['employee_name'],
      employeeSsnLast4: body['employee_ssn_last4'],
      payPeriodStart: DateTime.parse(body['pay_period_start']),
      payPeriodEnd: DateTime.parse(body['pay_period_end']),
      grossWages: (body['gross_wages'] as num).toDouble(),
      federalWithholding: (body['federal_withholding'] as num?)?.toDouble() ?? 0,
      stateWithholding: (body['state_withholding'] as num?)?.toDouble() ?? 0,
      taxYear: body['tax_year'] as int? ?? DateTime.now().year,
    );
    final computed = await PayrollEngine.compute941PayrollTaxes(record);
    await db.execute(
      '''INSERT INTO payroll_records
         (id, entity_id, employee_name, employee_ssn_last4, pay_period_start, pay_period_end,
          gross_wages, federal_withholding, social_security_wages, social_security_tax,
          medicare_wages, medicare_tax, state_withholding, employer_ss_tax,
          employer_medicare_tax, futa_tax, tax_year)
         VALUES (@id, @entity_id, @employee_name, @employee_ssn_last4, @pay_period_start, @pay_period_end,
          @gross_wages, @federal_withholding, @social_security_wages, @social_security_tax,
          @medicare_wages, @medicare_tax, @state_withholding, @employer_ss_tax,
          @employer_medicare_tax, @futa_tax, @tax_year)''',
      computed.toJson(),
    );
    final respBody = ApiResponse(data: computed.toJson(), statusCode: 201).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }

  Future<Response> quarterlyTotals(Request req, String entityId) async {
    final params = req.url.queryParameters;
    final taxYear = int.tryParse(params['tax_year'] ?? '') ?? DateTime.now().year;
    final quarter = int.tryParse(params['quarter'] ?? '') ?? 1;
    final quarterMonths = {
      1: [1, 2, 3], 2: [4, 5, 6],
      3: [7, 8, 9], 4: [10, 11, 12],
    };
    final months = quarterMonths[quarter]!;
    final result = await db.query(
      '''SELECT * FROM payroll_records
         WHERE entity_id = @eid AND tax_year = @year
         AND EXTRACT(MONTH FROM pay_period_start) = ANY(@months)''',
      {'eid': entityId, 'year': taxYear, 'months': months},
    );
    final records = result.map((r) => PayrollRecord.fromJson(r)).toList();
    final totals = PayrollEngine.compute941QuarterlyTotals(records);
    totals['quarter'] = quarter.toDouble();
    totals['tax_year'] = taxYear.toDouble();
    return Response.ok(
      ApiResponse(data: totals).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
