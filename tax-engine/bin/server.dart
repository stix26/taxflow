import 'package:tax_engine/api/server.dart';

Future<void> main() async {
  final engine = TaxEngineServer();
  await engine.start();
}
