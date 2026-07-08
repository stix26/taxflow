import 'dart:convert';

/// PostgreSQL v3 driver returns DECIMAL/NUMERIC columns as String.
/// This helper safely converts any value to double.
double toDouble(dynamic v) {
  if (v == null) return 0;
  if (v is double) return v;
  if (v is int) return v.toDouble();
  if (v is String) return double.parse(v);
  return 0;
}

/// PostgreSQL v3 driver returns JSONB columns as String.
/// This helper decodes them to a Map.
Map<String, dynamic>? decodeJson(dynamic v) {
  if (v == null) return null;
  if (v is Map) return v as Map<String, dynamic>;
  if (v is String) return jsonDecode(v) as Map<String, dynamic>;
  return null;
}

/// PostgreSQL v3 driver returns DATE/TIMESTAMP columns as DateTime.
/// This helper safely converts any value to DateTime.
DateTime? toDateTime(dynamic v) {
  if (v == null) return null;
  if (v is DateTime) return v;
  if (v is String) return DateTime.parse(v);
  return null;
}
