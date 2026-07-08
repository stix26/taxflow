import 'dart:io' show Platform;

class AppConfig {
  static AppConfig instance = AppConfig._();
  AppConfig._();

  String get jwtSecret => _env('JWT_SECRET', 'dev-secret-change-in-production');
  int get port => int.parse(_env('PORT', '8080'));
  String get dbHost => _env('DB_HOST', 'localhost');
  int get dbPort => int.parse(_env('DB_PORT', '5432'));
  String get dbName => _env('DB_NAME', 'taxflow');
  String get dbUser => _env('DB_USER', 'taxflow');
  String get dbPassword => _env('DB_PASSWORD', 'taxflow');
  String get environment => _env('ENVIRONMENT', 'development');

  static String _env(String key, String defaultValue) =>
      Platform.environment[key] ?? defaultValue;
}
