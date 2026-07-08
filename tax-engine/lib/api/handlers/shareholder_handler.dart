import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/basis/basis_tracker.dart';
import '../models/responses.dart';

class ShareholderHandler {
  final _uuid = Uuid();

  Future<Response> list(Request req, String entityId) async {
    final result = await db.query(
      'SELECT * FROM shareholders WHERE entity_id = @eid ORDER BY name',
      {'eid': entityId},
    );
    final shareholders = result.map((r) => Shareholder.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: shareholders.map((s) => s.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> create(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final shareholder = Shareholder(
      id: _uuid.v4(), entityId: entityId, userId: body['user_id'],
      name: body['name'], ssnLast4: body['ssn_last4'],
      ownershipPct: (body['ownership_pct'] as num).toDouble(),
      sharesOwned: body['shares_owned'] ?? 0,
      shareType: body['share_type'] ?? 'common',
    );
    await db.execute(
      '''INSERT INTO shareholders
         (id, entity_id, user_id, name, ssn_last4, ownership_pct, shares_owned, share_type)
         VALUES (@id, @entity_id, @user_id, @name, @ssn_last4, @ownership_pct, @shares_owned, @share_type)''',
      shareholder.toJson(),
    );
    final respBody = ApiResponse(data: shareholder.toJson(), statusCode: 201).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }

  Future<Response> computeBasis(Request req, String entityId, String shareholderId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final result = await db.query(
      'SELECT * FROM shareholders WHERE id = @sid AND entity_id = @eid',
      {'sid': shareholderId, 'eid': entityId},
    );
    if (result.isEmpty) {
      return Response.notFound('{"success":false,"error":"Shareholder not found"}');
    }
    var sh = Shareholder.fromJson(result.first);
    sh = await BasisTracker.computeStockBasis(
      sh,
      (body['ordinary_income'] as num?)?.toDouble() ?? 0,
      (body['distributions'] as num?)?.toDouble() ?? 0,
      (body['nondeductible_expenses'] as num?)?.toDouble() ?? 0,
    );
    await db.execute(
      '''UPDATE shareholders SET stock_basis = @stock_basis, updated_at = NOW()
         WHERE id = @id''',
      sh.toJson(),
    );
    return Response.ok(
      ApiResponse(data: sh.toJson()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
