class CoaTaxMapper {
  static final Map<String, String> _accountTypeToTaxCategory = {
    'income': 'revenue',
    'cost_of_goods_sold': 'cogs',
    'expense': 'deduction',
    'other_income': 'other_income',
    'other_expense': 'other_deduction',
  };

  static String accountTypeToTaxCategory(String accountType) {
    return _accountTypeToTaxCategory[accountType] ?? 'other';
  }

  static String? mapToFormLine(String accountType, String returnType) {
    const lineMap = {
      '1120s': {
        'revenue': '1a',
        'cogs': '2',
        'deduction': '7',
        'other_income': '5',
        'other_deduction': '17',
      },
      '1120': {
        'revenue': '1a',
        'cogs': '2',
        'deduction': '7',
        'other_income': '5',
        'other_deduction': '17',
      },
      '1065': {
        'revenue': '1a',
        'cogs': '2',
        'deduction': '7',
        'other_income': '5',
        'other_deduction': '17',
      },
    };
    return lineMap[returnType]?[accountTypeToTaxCategory(accountType)];
  }
}
