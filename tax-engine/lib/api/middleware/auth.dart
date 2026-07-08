import 'package:shelf/shelf.dart';
import 'package:dart_jsonwebtoken/dart_jsonwebtoken.dart';
import '../../config.dart';

class AuthMiddleware {
  static final AuthMiddleware instance = AuthMiddleware._();
  AuthMiddleware._();

  Middleware get middleware {
    return (Handler innerHandler) {
      return (Request request) async {
        if (_isPublicRoute(request)) {
          return innerHandler(request);
        }
        final authHeader = request.headers['authorization'];
        if (authHeader == null || !authHeader.startsWith('Bearer ')) {
          return Response.unauthorized(
            '{"success":false,"error":"Missing or invalid authorization header"}',
          );
        }
        final token = authHeader.substring(7);
        try {
          final jwt = JWT.verify(token, SecretKey(AppConfig.instance.jwtSecret));
          final userId = jwt.payload['sub']?.toString() ?? jwt.payload['userId']?.toString();
          if (userId == null) {
            return Response.forbidden(
              '{"success":false,"error":"Invalid token payload"}',
            );
          }
          final updatedRequest = request.change(context: {
            'user_id': userId,
            'user_role': jwt.payload['role']?.toString(),
            'org_id': jwt.payload['org_id']?.toString(),
          });
          return innerHandler(updatedRequest);
        } on JWTExpiredException {
          return Response.unauthorized(
            '{"success":false,"error":"Token expired"}',
          );
        } on JWTException {
          return Response.unauthorized(
            '{"success":false,"error":"Invalid token"}',
          );
        }
      };
    };
  }

  bool _isPublicRoute(Request request) {
    final path = request.url.path;
    final uriStr = request.requestedUri.toString();
    if (path == '/health' || path == 'health') return true;
    if (uriStr.contains('/health')) return true;
    return false;
  }

  static String? getUserId(Request request) {
    return request.context['user_id'] as String?;
  }

  static String? getUserRole(Request request) {
    return request.context['user_role'] as String?;
  }

  static String? getOrgId(Request request) {
    return request.context['org_id'] as String?;
  }
}
