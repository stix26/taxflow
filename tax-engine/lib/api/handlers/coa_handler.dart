import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../models/responses.dart';

class CoaHandler {
  final _uuid = Uuid();

  Future<Response> list(Request req, String entityId) async {
    final result = await db.query(
      'SELECT * FROM chart_of_accounts WHERE entity_id = @eid ORDER BY account_number',
      {'eid': entityId},
    );
    final accounts = result.map((r) => ChartOfAccounts.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: accounts.map((a) => a.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> create(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final coa = ChartOfAccounts(
      id: _uuid.v4(), entityId: entityId,
      accountNumber: body['account_number'],
      accountName: body['account_name'],
      accountType: body['account_type'],
      taxLineCode: body['tax_line_code'],
      taxLineDescription: body['tax_line_description'],
    );
    await db.execute(
      '''INSERT INTO chart_of_accounts (id, entity_id, account_number, account_name, account_type, tax_line_code, tax_line_description)
         VALUES (@id, @entity_id, @account_number, @account_name, @account_type, @tax_line_code, @tax_line_description)''',
      coa.toJson(),
    );
    final respBody = ApiResponse(data: coa.toJson(), statusCode: 201).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }

  Future<Response> delete(Request req, String entityId, String accountId) async {
    await db.execute(
      'DELETE FROM chart_of_accounts WHERE id = @aid AND entity_id = @eid',
      {'aid': accountId, 'eid': entityId},
    );
    return Response.ok(
      ApiResponse(data: {'deleted': accountId}).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
