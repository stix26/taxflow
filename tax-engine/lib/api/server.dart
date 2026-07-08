import 'dart:io';
import 'package:shelf/shelf.dart';
import 'package:shelf/shelf_io.dart';
import 'package:shelf_router/shelf_router.dart';
import '../config.dart';
import '../database/connection.dart';
import 'middleware/auth.dart';
import 'handlers/entity_handler.dart';
import 'handlers/coa_handler.dart';
import 'handlers/trial_balance_handler.dart';
import 'handlers/depreciation_handler.dart';
import 'handlers/payroll_handler.dart';
import 'handlers/return_handler.dart';
import 'handlers/k1_handler.dart';
import 'handlers/shareholder_handler.dart';
import 'handlers/state_handler.dart';
import 'handlers/carryover_handler.dart';

class TaxEngineServer {
  final entityHandler = EntityHandler();
  final coaHandler = CoaHandler();
  final tbHandler = TrialBalanceHandler();
  final deprHandler = DepreciationHandler();
  final payrollHandler = PayrollHandler();
  final returnHandler = ReturnHandler();
  final k1Handler = K1Handler();
  final shareholderHandler = ShareholderHandler();
  final stateHandler = StateHandler();
  final carryoverHandler = CarryoverHandler();

  Router get router {
    final r = Router();

    r.get('/health', (req) => Response.ok(
      '{"status":"ok","engine":"dart-tax-engine","version":"0.1.0"}',
      headers: {'content-type': 'application/json'},
    ));

    r.get('/entities', entityHandler.list);
    r.post('/entities', entityHandler.create);
    r.get('/entities/<id>', entityHandler.get);
    r.put('/entities/<id>', entityHandler.update);
    r.delete('/entities/<id>', entityHandler.delete);
    r.post('/entities/<id>/compute', entityHandler.computeReturn);

    r.get('/entities/<eid>/shareholders', shareholderHandler.list);
    r.post('/entities/<eid>/shareholders', shareholderHandler.create);
    r.post('/entities/<eid>/shareholders/<sid>/basis', shareholderHandler.computeBasis);

    r.get('/entities/<eid>/chart-of-accounts', coaHandler.list);
    r.post('/entities/<eid>/chart-of-accounts', coaHandler.create);
    r.delete('/entities/<eid>/chart-of-accounts/<aid>', coaHandler.delete);

    r.get('/entities/<eid>/trial-balance', tbHandler.list);
    r.post('/entities/<eid>/trial-balance', tbHandler.upload);

    r.get('/entities/<eid>/depreciation', deprHandler.list);
    r.post('/entities/<eid>/depreciation', deprHandler.create);
    r.post('/entities/<eid>/depreciation/compute', deprHandler.compute);

    r.get('/entities/<eid>/payroll', payrollHandler.list);
    r.post('/entities/<eid>/payroll', payrollHandler.create);
    r.get('/entities/<eid>/payroll/quarterly', payrollHandler.quarterlyTotals);

    r.get('/entities/<eid>/returns', returnHandler.list);
    r.get('/entities/<eid>/returns/<rid>', returnHandler.get);
    r.get('/entities/<eid>/returns/<rid>/schedule-k', returnHandler.scheduleK);

    r.post('/entities/<eid>/returns/<rid>/k1s', k1Handler.generateForReturn);
    r.get('/entities/<eid>/returns/<rid>/k1s', k1Handler.listForReturn);

    r.post('/entities/<eid>/state/apportionment', stateHandler.computeApportionment);
    r.get('/entities/<eid>/state/apportionment', stateHandler.list);

    r.get('/entities/<eid>/carryovers', carryoverHandler.list);
    r.post('/entities/<eid>/carryovers/process-nol', carryoverHandler.processNol);

    return r;
  }

  Future<void> start() async {
    final config = AppConfig.instance;
    await db.connect();
    print('Connected to PostgreSQL at ${config.dbHost}:${config.dbPort}/${config.dbName}');
    final handler = Pipeline()
        .addMiddleware(logRequests())
        .addMiddleware(AuthMiddleware.instance.middleware)
        .addHandler(router);
    final server = await serve(handler, InternetAddress.anyIPv4, config.port);
    print('TaxFlow Dart Engine listening on port ${config.port}');
    print('Environment: ${config.environment}');

    ProcessSignal.sigint.watch().listen((_) async {
      print('Shutting down...');
      await server.close();
      await db.close();
      print('Done.');
    });
  }
}
