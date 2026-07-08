import 'dart:convert';
import 'package:shelf/shelf.dart';
import '../../database/connection.dart';
import '../../models/models.dart';
import '../../engine/carryover/carryover_engine.dart';
import '../models/responses.dart';

class CarryoverHandler {
  Future<Response> list(Request req, String entityId) async {
    final result = await db.query(
      'SELECT * FROM carryover_tracker WHERE entity_id = @eid ORDER BY tax_year, type',
      {'eid': entityId},
    );
    final carryovers = result.map((r) => CarryoverTracker.fromJson(r)).toList();
    return Response.ok(
      ApiResponse(data: carryovers.map((c) => c.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }

  Future<Response> processNol(Request req, String entityId) async {
    final body = jsonDecode(await req.readAsString()) as Map<String, dynamic>;
    final currentYearIncome = (body['current_year_income'] as num).toDouble();
    final currentTaxYear = body['tax_year'] as int? ?? DateTime.now().year;
    final existingResult = await db.query(
      'SELECT * FROM carryover_tracker WHERE entity_id = @eid AND type = @type ORDER BY tax_year',
      {'eid': entityId, 'type': 'nol'},
    );
    final existing = existingResult.map((r) => CarryoverTracker.fromJson(r)).toList();
    final updated = await CarryoverEngine.processNolCarryover(
      existingCarryovers: existing,
      currentYearIncome: currentYearIncome,
      currentTaxYear: currentTaxYear,
    );
    for (final carryover in updated) {
      await db.execute(
        '''UPDATE carryover_tracker SET amount_used = @amount_used, amount_remaining = @amount_remaining
           WHERE id = @id''',
        carryover.toJson(),
      );
    }
    return Response.ok(
      ApiResponse(data: updated.map((c) => c.toJson()).toList()).toJsonString(),
      headers: {'content-type': 'application/json'},
    );
  }
}
