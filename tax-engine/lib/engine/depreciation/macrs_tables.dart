class MacrsTables {
  static const double bonusPct2027 = 0.60;

  static const Map<String, int> recoveryPeriods = {
    '3_year': 3, '5_year': 5, '7_year': 7,
    '10_year': 10, '15_year': 15, '20_year': 20,
    '27.5_year': 28, '39_year': 40,
  };

  static final Map<String, List<double>> gdsRates = {
    '3_year': [33.33, 44.45, 14.81, 7.41],
    '5_year': [20.00, 32.00, 19.20, 11.52, 11.52, 5.76],
    '7_year': [14.29, 24.49, 17.49, 12.49, 8.93, 8.92, 8.93, 4.46],
    '10_year': [10.00, 18.00, 14.40, 11.52, 9.22, 7.37, 6.55, 6.55, 6.56, 6.55, 3.28],
    '15_year': [5.00, 9.50, 8.55, 7.70, 6.93, 6.23, 5.90, 5.90, 5.91, 5.90, 5.91, 5.90, 5.91, 5.90, 5.91, 2.95],
    '20_year': [3.750, 7.219, 6.677, 6.177, 5.713, 5.285, 4.888, 4.522, 4.462, 4.461, 4.462, 4.461, 4.462, 4.461, 4.462, 4.461, 4.462, 4.461, 4.462, 2.231],
  };

  static final Map<String, List<double>> residentialRates = {
    '27.5_year': List.filled(28, 3.636),
  };

  static final Map<String, List<double>> nonresidentialRates = {
    '39_year': List.filled(40, 2.564),
  };

  static List<double> getRates(String macrsClass) {
    if (gdsRates.containsKey(macrsClass)) return gdsRates[macrsClass]!;
    if (residentialRates.containsKey(macrsClass)) return residentialRates[macrsClass]!;
    if (nonresidentialRates.containsKey(macrsClass)) return nonresidentialRates[macrsClass]!;
    return [];
  }

  static double computeBonusDepreciation(double costBasis, double bonusPct) {
    return costBasis * bonusPct;
  }

  static double computeSection179(
    double costBasis,
    double section179Amount,
    double phaseoutThreshold,
    double maxDeduction,
  ) {
    if (costBasis > phaseoutThreshold + maxDeduction) return 0;
    if (costBasis > phaseoutThreshold) {
      final reduction = costBasis - phaseoutThreshold;
      return (maxDeduction - reduction).clamp(0, maxDeduction);
    }
    return section179Amount.clamp(0, maxDeduction);
  }
}
