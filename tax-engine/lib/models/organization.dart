class Organization {
  final String id;
  final String name;
  final String slug;
  final String plan;
  final int maxMembers;
  final DateTime createdAt;
  final DateTime updatedAt;

  Organization({
    required this.id, required this.name, required this.slug,
    this.plan = 'free', this.maxMembers = 10,
    DateTime? createdAt, DateTime? updatedAt,
  }) : createdAt = createdAt ?? DateTime.now(),
       updatedAt = updatedAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
    'id': id, 'name': name, 'slug': slug, 'plan': plan,
    'max_members': maxMembers, 'created_at': createdAt.toIso8601String(),
    'updated_at': updatedAt.toIso8601String(),
  };
}
