import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/entities/entity_factory.dart';
import '../middleware/auth.dart';
import '../models/responses.dart';

class EntityHandler {
  final _uuid = Uuid();

  Future<Response> list(Request req) async {
    final orgId = AuthMiddleware.getOrgId(req);
    final userId = AuthMiddleware.getUserId(req);
    final resolvedOrgId = orgId ?? await _resolveOrgId(userId) ?? 'default';
    final result = await db.query(
      'SELECT * FROM entities WHERE org_id = @org_id ORDER BY name',
      {'org_id': resolvedOrgId},
    );
    final entities = result.map((r) => Entity.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: entities.map((e) => e.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  /// Maps shorthand entity type values to full DB enum values.
  static const _entityTypeMap = <String, String>{
    'C': 'c_corporation',
    'c_corporation': 'c_corporation',
    'S': 's_corporation',
    's_corporation': 's_corporation',
    'P': 'partnership',
    'partnership': 'partnership',
    'LLC': 'llc',
    'llc': 'llc',
    'SP': 'sole_proprietorship',
    'sole_proprietorship': 'sole_proprietorship',
  };

  Future<Response> create(Request req) async {
    try {
      final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
      final orgId = AuthMiddleware.getOrgId(req);
      final userId = AuthMiddleware.getUserId(req);
      final resolvedOrgId = orgId ?? await _resolveOrgId(userId);
      final rawType = body['entity_type'] ?? body['type'] ?? 'c_corporation';
      final mappedType = _entityTypeMap[rawType.toString()] ?? 'c_corporation';
      final entity = Entity(
        id: _uuid.v4(), orgId: resolvedOrgId ?? 'default',
        name: body['name'],
        ein: body['ein'] ?? 'PEND-${_uuid.v4().substring(0, 8)}',
        entityType: mappedType,
        fiscalYearEnd: body['fiscal_year_end'] ?? '12-31',
        state: body['state'] ?? 'IL',
        accountingMethod: body['accounting_method'] ?? 'accrual',
      );
      await db.execute(
        '''INSERT INTO entities (id, org_id, name, ein, entity_type, fiscal_year_end, state, accounting_method)
           VALUES (@id, @org_id, @name, @ein, @entity_type, @fiscal_year_end, @state, @accounting_method)''',
        entity.toJson(),
      );
      final respBody = ApiResponse(data: entity.toJson(), statusCode: 201).toJsonString();
      return Response(201, body: respBody, headers: {'content-type': 'application/json'});
    } catch (e) {
      return Response.internalServerError(
        body: '{"success":false,"error":"${e.toString().replaceAll('"', "'")}"}',
        headers: {'content-type': 'application/json'},
      );
    }
  }

  Future<Response> get(Request req, String id) async {
    final result = await db.query('SELECT * FROM entities WHERE id = @id', {'id': id});
    if (result.isEmpty) {
      return Response.notFound('{"success":false,"error":"Entity not found"}');
    }
    return Response.ok(
      ApiResponse(data: Entity.fromJson(result.first).toJson()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> update(Request req, String id) async {
    try {
      final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
      final existing = await db.query('SELECT * FROM entities WHERE id = @id', {'id': id});
      if (existing.isEmpty) {
        return Response.notFound('{"success":false,"error":"Entity not found"}');
      }
      final fields = <String>[];
      final params = <String, dynamic>{'id': id};
      for (final key in ['name', 'ein', 'entity_type', 'fiscal_year_end', 'state',
                          'address_line1', 'address_line2', 'city', 'state_code',
                          'zip', 'phone', 'email', 'accounting_method', 'naics_code']) {
        if (body.containsKey(key)) {
          fields.add('$key = @$key');
          params[key] = body[key];
        }
      }
      if (fields.isNotEmpty) {
        final setClause = fields.join(', ');
        await db.execute('UPDATE entities SET $setClause, updated_at = NOW() WHERE id = @id', params);
      }
      final updated = await db.query('SELECT * FROM entities WHERE id = @id', {'id': id});
      return Response.ok(
        ApiResponse(data: Entity.fromJson(updated.first).toJson()).toJsonString(),
        headers: {'content-type': 'application/json'},
      );
    } catch (e) {
      return Response.internalServerError(
        body: '{"success":false,"error":"${e.toString().replaceAll('"', "'")}"}',
        headers: {'content-type': 'application/json'},
      );
    }
  }

  Future<String?> _resolveOrgId(String? userId) async {
    if (userId == null) return null;
    final result = await db.query(
      'SELECT org_id FROM organization_members WHERE user_id = @uid LIMIT 1',
      {'uid': userId},
    );
    if (result.isNotEmpty) return result.first['org_id']?.toString();
    final orgResult = await db.query(
      'SELECT id FROM organizations WHERE id = @uid LIMIT 1',
      {'uid': userId},
    );
    if (orgResult.isNotEmpty) return orgResult.first['id']?.toString();
    await db.execute(
      'INSERT INTO organizations (id, name, slug) VALUES (@id, @name, @slug) ON CONFLICT (id) DO NOTHING',
      {'id': userId, 'name': 'Default Organization', 'slug': 'default'},
    );
    return userId;
  }

  Future<Response> delete(Request req, String id) async {
    await db.execute('DELETE FROM entities WHERE id = @id', {'id': id});
    return Response.ok(
      ApiResponse(data: {'deleted': id}).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> computeReturn(Request req, String id) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final taxYear = body['tax_year'] as int? ?? DateTime.now().year;
    final entityResult = await db.query('SELECT * FROM entities WHERE id = @id', {'id': id});
    if (entityResult.isEmpty) {
      return Response.notFound('{"success":false,"error":"Entity not found"}');
    }
    final entity = Entity.fromJson(entityResult.first);
    final engine = createEntityEngine(entity, taxYear);
    final tbResult = await db.query(
      'SELECT * FROM trial_balance_entries WHERE entity_id = @id AND tax_year = @year',
      {'id': id, 'year': taxYear},
    );
    final tb = tbResult.map((r) => TrialBalanceEntry.fromJson(r)).toList();
    final deprResult = await db.query(
      'SELECT * FROM depreciation_schedules WHERE entity_id = @id AND tax_year = @year',
      {'id': id, 'year': taxYear},
    );
    final depr = deprResult.map((r) => DepreciationSchedule.fromJson(r)).toList();
    final carryoverResult = await db.query(
      'SELECT * FROM carryover_tracker WHERE entity_id = @id',
      {'id': id},
    );
    final carryovers = carryoverResult.map((r) => CarryoverTracker.fromJson(r)).toList();
    final returnData = await engine.computeReturn(tb, depr, carryovers);
    final returnMap = returnData.toJson();
    returnMap['id'] = _uuid.v4();
    returnMap['entity_id'] = id;
    if (returnMap['return_json'] is Map) {
      returnMap['return_json'] = jsonEncode(returnMap['return_json']);
    }
    await db.execute(
      '''INSERT INTO tax_returns (id, entity_id, tax_year, return_type, status, return_json,
         total_income, total_deductions, taxable_income, total_tax)
         VALUES (@id, @entity_id, @tax_year, @return_type, @status, @return_json::jsonb,
         @total_income, @total_deductions, @taxable_income, @total_tax)''',
      returnMap,
    );
    final respBody = ApiResponse(data: returnMap, statusCode: 201).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }
}
