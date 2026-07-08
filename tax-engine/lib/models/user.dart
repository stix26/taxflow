class User {
  final String id;
  final String email;
  final String fullName;
  final String role;
  final bool totpEnabled;
  final DateTime createdAt;
  final DateTime updatedAt;

  User({
    required this.id, required this.email, required this.fullName,
    this.role = 'user', this.totpEnabled = false,
    DateTime? createdAt, DateTime? updatedAt,
  }) : createdAt = createdAt ?? DateTime.now(),
       updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'email': email, 'full_name': fullName, 'role': role,
    'totp_enabled': totpEnabled, 'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };
}
