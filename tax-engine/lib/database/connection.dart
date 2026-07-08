import 'package:postgres/postgres.dart';
import '../config.dart';

class DatabaseConnection {
  Pool? _pool;

  Future<void> connect() async {
    final cfg = AppConfig.instance;
    _pool = Pool.withEndpoints(
      [
        Endpoint(
          host: cfg.dbHost,
          port: cfg.dbPort,
          database: cfg.dbName,
          username: cfg.dbUser,
          password: cfg.dbPassword,
        ),
      ],
      settings: PoolSettings(
        timeZone: 'UTC',
        sslMode: SslMode.disable,
      ),
    );
    await _pool!.run((session) async {
      await session.execute('SELECT 1');
    });
  }

  Pool get pool {
    if (_pool == null) throw StateError('Database not connected. Call connect() first.');
    return _pool!;
  }

  Future<List<Map<String, dynamic>>> query(
    String sql, [
    Map<String, dynamic>? params,
  ]) async {
    return pool.run((session) async {
      final result = await session.execute(Sql.named(sql), parameters: params != null ? filterParams(sql, params) : null);
      return result.map((row) => row.toColumnMap()).toList();
    });
  }

  /// Filters a params map to only include keys referenced as @param_name in the SQL.
  /// This prevents PostgreSQL v3 driver errors from superfluous variables.
  static Map<String, dynamic> filterParams(String sql, Map<String, dynamic> params) {
    final regex = RegExp(r'@(\w+)');
    final matches = regex.allMatches(sql).map((m) => m.group(1)!).toSet();
    return params..removeWhere((key, _) => !matches.contains(key));
  }

  Future<void> execute(String sql, [Map<String, dynamic>? params]) async {
    await pool.run((session) async {
      await session.execute(Sql.named(sql), parameters: params != null ? filterParams(sql, params) : null);
    });
  }

  Future<T> transaction<T>(Future<T> Function() fn) async {
    return pool.runTx((_) async {
      return await fn();
    });
  }

  Future<void> close() async {
    await _pool?.close();
    _pool = null;
  }
}

final db = DatabaseConnection();
