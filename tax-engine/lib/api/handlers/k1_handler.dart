import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/returns/k1_generator.dart';
import '../models/responses.dart';

class K1Handler {
  final _uuid = Uuid();

  Future<Response> generateForReturn(Request req, String entityId, String returnId) async {
    final returnResult = await db.query(
      'SELECT * FROM tax_returns WHERE id = @rid AND entity_id = @eid',
      {'rid': returnId, 'eid': entityId},
    );
    if (returnResult.isEmpty) {
      return Response.notFound('{"success":false,"error":"Return not found"}');
    }
    final returnData = TaxReturn.fromJson(returnResult.first);
    final shareholderResult = await db.query(
      'SELECT * FROM shareholders WHERE entity_id = @eid',
      {'eid': entityId},
    );
    if (shareholderResult.isEmpty) {
      return Response.ok(
        ApiResponse(data: {'k1s': [], 'message': 'No shareholders found'}).toJsonString(),
        headers: {'content-type': 'application/json'},
      );
    }
    final shareholders = shareholderResult.map((r) => Shareholder.fromJson(r)).toList();
    final k1s = <K1Record>[];
    final k1Type = returnData.returnType == '1065' ? '1065' : '1120s';
    for (final sh in shareholders) {
      final k1 = k1Type == '1065'
          ? K1Generator.generateFor1065(returnData, sh, sh.ownershipPct)
          : K1Generator.generateFor1120S(returnData, sh, sh.ownershipPct);
      final k1WithId = K1Record(
        id: _uuid.v4(),
        returnId: returnId,
        shareholderId: sh.id,
        taxYear: returnData.taxYear,
        k1Type: k1Type,
        status: 'draft',
        k1Json: k1.k1Json,
        ordinaryIncome: k1.ordinaryIncome,
        interestIncome: k1.interestIncome,
        dividendIncome: k1.dividendIncome,
        netCapitalGain: k1.netCapitalGain,
        charitableContributions: k1.charitableContributions,
        section179Deduction: k1.section179Deduction,
      );
      await db.execute(
        '''INSERT INTO k1_records
           (id, return_id, shareholder_id, tax_year, k1_type, status, k1_json,
            ordinary_income, interest_income, dividend_income, net_capital_gain,
            charitable_contributions, section_179_deduction)
           VALUES (@id, @return_id, @shareholder_id, @tax_year, @k1_type, @status, @k1_json::jsonb,
            @ordinary_income, @interest_income, @dividend_income, @net_capital_gain,
            @charitable_contributions, @section_179_deduction)''',
        k1WithId.toJson(),
      );
      k1s.add(k1WithId);
    }
    final respBody = ApiResponse(data: k1s.map((k) => k.toJson()).toList(), statusCode: 201).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }

  Future<Response> listForReturn(Request req, String entityId, String returnId) async {
    final result = await db.query(
      'SELECT * FROM k1_records WHERE return_id = @rid ORDER BY shareholder_id',
      {'rid': returnId},
    );
    final k1s = result.map((r) => K1Record.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: k1s.map((k) => k.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
