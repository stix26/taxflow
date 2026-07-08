class StateRates {
  static const Map<String, double> _corporateRates = {
    'AL': 0.0650, 'AK': 0.0900, 'AZ': 0.0490, 'AR': 0.0380,
    'CA': 0.0884, 'CO': 0.0440, 'CT': 0.0750, 'DE': 0.0870,
    'FL': 0.0550, 'GA': 0.0570, 'HI': 0.0640, 'ID': 0.0580,
    'IL': 0.0950, 'IN': 0.0470, 'IA': 0.0700, 'KS': 0.0400,
    'KY': 0.0500, 'LA': 0.0750, 'ME': 0.0540, 'MD': 0.0825,
    'MA': 0.0800, 'MI': 0.0600, 'MN': 0.0980, 'MS': 0.0500,
    'MO': 0.0400, 'MT': 0.0675, 'NE': 0.0750, 'NV': 0.0000,
    'NH': 0.0750, 'NJ': 0.0900, 'NM': 0.0590, 'NY': 0.0650,
    'NC': 0.0250, 'ND': 0.0400, 'OH': 0.0000, 'OK': 0.0400,
    'OR': 0.0730, 'PA': 0.0890, 'RI': 0.0700, 'SC': 0.0500,
    'SD': 0.0000, 'TN': 0.0650, 'TX': 0.0000, 'UT': 0.0485,
    'VT': 0.0830, 'VA': 0.0600, 'WA': 0.0000, 'WV': 0.0650,
    'WI': 0.0790, 'WY': 0.0000, 'DC': 0.0825,
  };

  static double getRate(String stateCode) {
    return _corporateRates[stateCode.toUpperCase()] ?? 0.0;
  }

  static bool hasCorporateIncomeTax(String stateCode) {
    return (stateCode.toUpperCase() != 'NV' &&
            stateCode.toUpperCase() != 'OH' &&
            stateCode.toUpperCase() != 'SD' &&
            stateCode.toUpperCase() != 'TX' &&
            stateCode.toUpperCase() != 'WA' &&
            stateCode.toUpperCase() != 'WY');
  }
}
