import 'package:shelf/shelf.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../models/responses.dart';

class ReturnHandler {
  Future<Response> list(Request req, String entityId) async {
    final taxYear = int.tryParse(req.url.queryParameters['tax_year'] ?? '') ?? 0;
    var sql = 'SELECT * FROM tax_returns WHERE entity_id = @eid';
    final params = <String, dynamic>{'eid': entityId};
    if (taxYear > 0) {
      sql += ' AND tax_year = @year';
      params['year'] = taxYear;
    }
    sql += ' ORDER BY tax_year DESC, created_at DESC';
    final result = await db.query(sql, params);
    final returns = result.map((r) => TaxReturn.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: returns.map((r) => r.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> get(Request req, String entityId, String returnId) async {
    final result = await db.query(
      'SELECT * FROM tax_returns WHERE id = @rid AND entity_id = @eid',
      {'rid': returnId, 'eid': entityId},
    );
    if (result.isEmpty) {
      return Response.notFound('{"success":false,"error":"Return not found"}');
    }
    return Response.ok(
      ApiResponse(data: TaxReturn.fromJson(result.first).toJson()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> scheduleK(Request req, String entityId, String returnId) async {
    final result = await db.query(
      'SELECT * FROM tax_returns WHERE id = @rid AND entity_id = @eid',
      {'rid': returnId, 'eid': entityId},
    );
    if (result.isEmpty) {
      return Response.notFound('{"success":false,"error":"Return not found"}');
    }
    final returnData = TaxReturn.fromJson(result.first);
    final json = returnData.returnJson ?? {};
    return Response.ok(
      ApiResponse(data: {
        'return_id': returnId,
        'entity_id': entityId,
        'tax_year': returnData.taxYear,
        'return_type': returnData.returnType,
        'status': returnData.status,
        'total_income': returnData.totalIncome,
        'total_deductions': returnData.totalDeductions,
        'taxable_income': returnData.taxableIncome,
        'total_tax': returnData.totalTax,
        'schedule_k': json['income'],
        'deductions': json['deductions'],
        'taxes': json['taxes'],
      }).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
