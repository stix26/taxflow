import 'dart:convert';

class ApiResponse {
  final bool success;
  final dynamic data;
  final String? error;
  final int statusCode;

  ApiResponse({
    this.success = true, this.data, this.error, this.statusCode = 200,
  });

  Map<String, dynamic> toJson() => {
    'success': success,
    if (data != null) 'data': data,
    if (error != null) 'error': error,
  };

  String toJsonString() => jsonEncode(toJson());
}

class PaginatedResponse {
  final List<dynamic> items;
  final int total;
  final int page;
  final int perPage;

  PaginatedResponse({
    required this.items, required this.total,
    this.page = 1, this.perPage = 100,
  });

  Map<String, dynamic> toJson() => {
    'items': items, 'total': total,
    'page': page, 'per_page': perPage,
    'total_pages': (total / perPage).ceil(),
  };
}
