import 'dart:convert';
import 'package:shelf/shelf.dart';
import 'package:uuid/uuid.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/depreciation/depreciation_engine.dart';
import '../models/responses.dart';

class DepreciationHandler {
  final _uuid = Uuid();

  Future<Response> list(Request req, String entityId) async {
    final taxYear = int.tryParse(req.url.queryParameters['tax_year'] ?? '') ?? DateTime.now().year;
    final result = await db.query(
      'SELECT * FROM depreciation_schedules WHERE entity_id = @eid AND tax_year = @year ORDER BY asset_name',
      {'eid': entityId, 'year': taxYear},
    );
    final assets = result.map((r) => DepreciationSchedule.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: assets.map((a) => a.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> create(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final asset = DepreciationSchedule(
      id: _uuid.v4(), entityId: entityId,
      assetName: body['asset_name'],
      assetCategory: body['asset_category'],
      placedInService: DateTime.parse(body['placed_in_service']),
      costBasis: (body['cost_basis'] as num).toDouble(),
      salvageValue: (body['salvage_value'] as num?)?.toDouble() ?? 0,
      usefulLifeYears: body['useful_life_years'] as int?,
      depreciationMethod: body['depreciation_method'],
      macrsClass: body['macrs_class'],
      section179Amount: (body['section_179_amount'] as num?)?.toDouble() ?? 0,
      bonusPct: (body['bonus_pct'] as num?)?.toDouble() ?? 0,
      taxYear: body['tax_year'] as int? ?? DateTime.now().year,
    );
    await db.execute(
      '''INSERT INTO depreciation_schedules
         (id, entity_id, asset_name, asset_category, placed_in_service, cost_basis,
          salvage_value, useful_life_years, depreciation_method, macrs_class,
          section_179_amount, bonus_pct, tax_year)
         VALUES (@id, @entity_id, @asset_name, @asset_category, @placed_in_service, @cost_basis,
          @salvage_value, @useful_life_years, @depreciation_method, @macrs_class,
          @section_179_amount, @bonus_pct, @tax_year)''',
      asset.toJson(),
    );
    final respBody = ApiResponse(data: asset.toJson(), statusCode: 201).toJsonString();
    return Response(201, body: respBody, headers: {'content-type': 'application/json'});
  }

  Future<Response> compute(Request req, String entityId) async {
    final taxYear = int.tryParse(req.url.queryParameters['tax_year'] ?? '') ?? DateTime.now().year;
    final result = await db.query(
      'SELECT * FROM depreciation_schedules WHERE entity_id = @eid AND tax_year <= @year',
      {'eid': entityId, 'year': taxYear},
    );
    final assets = result.map((r) => DepreciationSchedule.fromJson(r)).toList();
    final computed = await DepreciationEngine.computeAll(assets, taxYear);
    for (final asset in computed) {
      await db.execute(
        '''UPDATE depreciation_schedules SET
           accumulated_depreciation = @accumulated_depreciation,
           current_year_depreciation = @current_year_depreciation,
           updated_at = NOW()
           WHERE id = @id''',
        asset.toJson(),
      );
    }
    return Response.ok(
      ApiResponse(data: computed.map((a) => a.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
