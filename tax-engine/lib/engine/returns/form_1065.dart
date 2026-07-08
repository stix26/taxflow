import '../../models/models.dart';

class Form1065 {
  static const Map<String, String> scheduleKLayout = {
    '1': 'Ordinary business income (loss)',
    '2': 'Net rental real estate income',
    '3a': 'Other net rental income',
    '4': 'Guaranteed payments',
    '5': 'Interest income',
    '6a': 'Ordinary dividends',
    '7': 'Royalty income',
    '8': 'Net short-term capital gain',
    '9a': 'Net long-term capital gain',
    '10': 'Net section 1231 gain',
    '11': 'Other income',
    '12': 'Section 179 deduction',
    '13a': 'Charitable contributions',
    '13b': 'Investment interest expense',
    '13c': 'Section 59(e)(2) expenditures',
    '13d': 'Other deductions',
    '14a': 'Net earnings (loss) from self-employment',
    '15': 'Other information',
  };

  static Map<String, double> buildScheduleKFromReturn(TaxReturn returnData) {
    final json = returnData.returnJson ?? {};
    final income = (json['income'] as Map<String, dynamic>?)?.map(
      (k, v) => MapEntry(k, (v as num).toDouble()),
    ) ?? {};
    final deductions = (json['deductions'] as Map<String, dynamic>?)?.map(
      (k, v) => MapEntry(k, (v as num).toDouble()),
    ) ?? {};
    final totalIncome = income.values.fold(0.0, (a, b) => a + b);
    final totalDeductions = deductions.values.fold(0.0, (a, b) => a + b);
    return {
      '1': totalIncome - totalDeductions,
      '5': income['interest'] ?? 0,
    };
  }

  static List<Map<String, dynamic>> generateK1s(
    Map<String, double> scheduleK,
    List<Shareholder> partners,
  ) {
    return partners.map((partner) {
      final pct = partner.ownershipPct / 100;
      return <String, dynamic>{
        'partner_id': partner.id,
        'partner_name': partner.name,
        'ownership_pct': partner.ownershipPct,
        'ordinary_income': (scheduleK['1'] ?? 0) * pct,
        'interest_income': (scheduleK['5'] ?? 0) * pct,
        'self_employment_earnings': (scheduleK['14a'] ?? 0) * pct,
      };
    }).toList();
  }
}
