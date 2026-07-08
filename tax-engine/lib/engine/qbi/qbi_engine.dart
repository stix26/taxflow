class QbiEngine {
  static const double qbiRate = 0.20;
  static const double phaseinThresholdSingle = 191950;
  static const double phaseinThresholdJoint = 383900;
  static const double phaseinRange = 100000;
  static const double wageLimitRate = 0.50;
  static const double wagePropertyLimitRate = 0.25;

  static double computeQbiDeduction({
    required double qbiIncome,
    required double taxableIncomeBeforeQbi,
    required double w2Wages,
    required double unadjustedBasis,
    required String filingStatus,
    bool isSstb = false,
  }) {
    if (qbiIncome <= 0 || taxableIncomeBeforeQbi <= 0) return 0;
    final threshold = filingStatus == 'married_joint'
        ? phaseinThresholdJoint : phaseinThresholdSingle;
    if (taxableIncomeBeforeQbi <= threshold || !isSstb) {
      return (qbiIncome * qbiRate)
          .clamp(0, taxableIncomeBeforeQbi * qbiRate);
    }
    final exceeded = taxableIncomeBeforeQbi - threshold;
    final phaseinPct = (exceeded / phaseinRange).clamp(0, 1);
    final tentativeQbi = qbiIncome * qbiRate;
    final wageLimit = (w2Wages * wageLimitRate)
        + (unadjustedBasis * wagePropertyLimitRate * 0.0);
    if (!isSstb) {
      return tentativeQbi.clamp(0, taxableIncomeBeforeQbi * qbiRate);
    }
    if (phaseinPct >= 1) return 0;
    final phasedOutWageLimit = wageLimit * phaseinPct;
    final phasedInWageLimit = wageLimit * (1 - phaseinPct);
    final reduction = (tentativeQbi - phasedOutWageLimit) * phaseinPct;
    return (tentativeQbi - reduction)
        .clamp(phasedInWageLimit, taxableIncomeBeforeQbi * qbiRate);
  }

  static double computeSpecifiedServiceThreshold(
    double taxableIncome,
    double totalQbi,
  ) {
    if (taxableIncome <= 0) return 0;
    return totalQbi * qbiRate;
  }
}
