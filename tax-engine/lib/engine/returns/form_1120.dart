import '../../models/models.dart';

class Form1120 {
  static const Map<String, String> scheduleLayout = {
    '1a': 'Gross receipts',
    '1b': 'Returns and allowances',
    '1c': 'Net receipts',
    '2': 'Cost of goods sold',
    '3': 'Gross profit',
    '4': 'Dividends',
    '5': 'Interest',
    '6': 'Gross rents',
    '7': 'Gross royalties',
    '8': 'Capital gain net income',
    '9': 'Net gain from section 1231',
    '10': 'Other income',
    '11': 'Total income',
    '12': 'Compensation of officers',
    '13': 'Salaries and wages',
    '14': 'Repairs and maintenance',
    '15': 'Bad debts',
    '16': 'Rents',
    '17': 'Taxes and licenses',
    '18': 'Interest',
    '19': 'Charitable contributions',
    '20': 'Depreciation',
    '21': 'Depletion',
    '22': 'Advertising',
    '23': 'Pension and profit-sharing',
    '24': 'Employee benefit programs',
    '25': 'Other deductions',
    '26': 'Total deductions',
    '27': 'Taxable income before NOL and DRD',
    '28a': 'Net operating loss deduction',
    '28b': 'Dividends received deduction',
    '29': 'Taxable income',
  };

  static Map<String, double> buildScheduleC(List<TrialBalanceEntry> tb) {
    double cogs = 0;
    for (final entry in tb.where((e) => e.accountId.startsWith('5'))) {
      cogs += entry.balance.abs();
    }
    return {'2': cogs};
  }

  static double computeDrd(
    double taxableIncome,
    double dividendsReceived,
    double ownershipPct,
  ) {
    if (dividendsReceived <= 0) return 0;
    double drdRate;
    if (ownershipPct >= 0.80) {
      drdRate = 1.0;
    } else if (ownershipPct >= 0.20) {
      drdRate = 0.65;
    } else {
      drdRate = 0.50;
    }
    final tentativeDrd = dividendsReceived * drdRate;
    final drdLimit = taxableIncome * drdRate;
    return tentativeDrd < drdLimit ? tentativeDrd : drdLimit;
  }
}
