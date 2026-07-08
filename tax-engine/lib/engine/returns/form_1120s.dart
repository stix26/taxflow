import '../../models/models.dart';

class Form1120S {
  static const Map<String, String> scheduleKLayout = {
    '1a': 'Ordinary income (loss) from trade or business',
    '1b': 'Net income (loss) from rental real estate',
    '2': 'Net capital gain (loss)',
    '3a': 'Other net gain (loss)',
    '4': 'Interest income',
    '5': 'Dividend income',
    '6': 'Royalty income',
    '7': 'Net short-term capital gain (loss)',
    '8a': 'Net long-term capital gain (loss)',
    '9': 'Section 1231 gain (loss)',
    '10': 'Other income (loss)',
    '11a': 'Charitable contributions',
    '11b': 'Section 179 deduction',
    '12a': 'Other deductions',
    '12b': 'Total deductions',
    '13': 'Total income (loss)',
  };

  static Map<String, double> buildScheduleK(TaxReturn returnData) {
    final json = returnData.returnJson ?? {};
    final income = json['income'] as Map<String, dynamic>? ?? {};
    final deductions = json['deductions'] as Map<String, dynamic>? ?? {};
    final totalIncome = income.values.fold(0.0, (a, b) => a + (b as num).toDouble());
    final totalDeductions = deductions.values.fold(0.0, (a, b) => a + (b as num).toDouble());
    return {
      '1a': totalIncome,
      '12b': totalDeductions,
      '13': totalIncome - totalDeductions,
    };
  }

  static Map<String, double> computeShareholderAllocations(
    Map<String, double> scheduleK,
    List<Shareholder> shareholders,
  ) {
    final allocations = <String, double>{};
    for (final sh in shareholders) {
      final pct = sh.ownershipPct / 100;
      allocations[sh.id] = (scheduleK['13'] ?? 0) * pct;
    }
    return allocations;
  }

  static Map<String, dynamic> buildScheduleM1(TaxReturn before, TaxReturn after) {
    final beforeJson = before.returnJson ?? {};
    final afterJson = after.returnJson ?? {};
    return {
      '1': 'Net income (loss) per books',
      '2': 'Federal tax expense',
      '3': 'Excess of capital losses over capital gains',
      '4': 'Income subject to tax not recorded on books',
      '5': 'Expenses recorded on books not deducted on return',
      '6': 'Total of lines 1 through 5',
      '7': 'Income recorded on books not included on return',
      '8': 'Deductions on return not charged against book income',
      '9': 'Total of lines 7 and 8',
      '10': 'Income (loss) per return',
      'book_income': beforeJson['taxable_income'] ?? 0,
      'return_income': afterJson['taxable_income'] ?? 0,
    };
  }
}
