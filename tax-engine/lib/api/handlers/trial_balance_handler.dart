import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../models/responses.dart';

class TrialBalanceHandler {
  final _uuid = Uuid();

  Future<Response> list(Request req, String entityId) async {
    final params = req.url.queryParameters;
    final taxYear = int.tryParse(params['tax_year'] ?? '') ?? DateTime.now().year;
    final result = await db.query(
      'SELECT * FROM trial_balance_entries WHERE entity_id = @eid AND tax_year = @year ORDER BY period, account_id',
      {'eid': entityId, 'year': taxYear},
    );
    final entries = result.map((r) => TrialBalanceEntry.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: entries.map((e) => e.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> upload(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as List;
    final taxYear = int.tryParse(req.url.queryParameters['tax_year'] ?? '') ?? DateTime.now().year;
    final entries = body.map((item) {
      final map = item as Map<String, dynamic>;
      return TrialBalanceEntry(
        id: _uuid.v4(), entityId: entityId, accountId: map['account_id'],
        taxYear: taxYear, period: map['period'],
        debit: toDouble(map['debit']),
        credit: toDouble(map['credit']),
      );
    }).toList();
    for (final entry in entries) {
      await db.execute(
        '''INSERT INTO trial_balance_entries (id, entity_id, account_id, tax_year, period, debit, credit)
           VALUES (@id, @entity_id, @account_id, @tax_year, @period, @debit, @credit)''',
        entry.toJson(),
      );
    }
    final respBody = ApiResponse(data: {'imported': entries.length}).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }
}
