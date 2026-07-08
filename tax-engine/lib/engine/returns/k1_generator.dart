import '../../models/models.dart';

class K1Generator {
  static K1Record generateFor1120S(
    TaxReturn returnData,
    Shareholder shareholder,
    double ownershipPct,
  ) {
    final scheduleK = _extractScheduleK(returnData);
    final alloc = _allocateByPct(scheduleK, ownershipPct / 100);
    return K1Record(
      id: '', returnId: returnData.id, shareholderId: shareholder.id,
      taxYear: returnData.taxYear, k1Type: '1120s', status: 'draft',
      k1Json: {
        'schedule_k': scheduleK,
        'allocations': alloc,
        'shareholder': shareholder.toJson(),
      },
      ordinaryIncome: alloc['1a'] ?? 0,
      interestIncome: alloc['4'] ?? 0,
      dividendIncome: alloc['5'] ?? 0,
      netCapitalGain: alloc['2'] ?? 0,
      charitableContributions: alloc['11a'] ?? 0,
      section179Deduction: alloc['11b'] ?? 0,
    );
  }

  static K1Record generateFor1065(
    TaxReturn returnData,
    Shareholder partner,
    double ownershipPct,
  ) {
    final scheduleK = _extractScheduleK_1065(returnData);
    final alloc = _allocateByPct(scheduleK, ownershipPct / 100);
    return K1Record(
      id: '', returnId: returnData.id, shareholderId: partner.id,
      taxYear: returnData.taxYear, k1Type: '1065', status: 'draft',
      k1Json: {
        'schedule_k': scheduleK,
        'allocations': alloc,
        'partner': partner.toJson(),
      },
      ordinaryIncome: alloc['1'] ?? 0,
      interestIncome: alloc['5'] ?? 0,
      charitableContributions: alloc['13a'] ?? 0,
      section179Deduction: alloc['12'] ?? 0,
    );
  }

  static Map<String, double> _extractScheduleK(TaxReturn returnData) {
    final json = returnData.returnJson ?? {};
    final income = (json['income'] as Map<String, dynamic>?)?.map(
      (k, v) => MapEntry(k, (v as num).toDouble()),
    ) ?? {};
    final deductions = (json['deductions'] as Map<String, dynamic>?)?.map(
      (k, v) => MapEntry(k, (v as num).toDouble()),
    ) ?? {};
    return {
      '1a': income.values.fold(0.0, (a, b) => a + b),
      '12b': deductions.values.fold(0.0, (a, b) => a + b),
      '13': income.values.fold(0.0, (a, b) => a + b) - deductions.values.fold(0.0, (a, b) => a + b),
    };
  }

  static Map<String, double> _extractScheduleK_1065(TaxReturn returnData) {
    final json = returnData.returnJson ?? {};
    final income = (json['income'] as Map<String, dynamic>?)?.map(
      (k, v) => MapEntry(k, (v as num).toDouble()),
    ) ?? {};
    final deductions = (json['deductions'] as Map<String, dynamic>?)?.map(
      (k, v) => MapEntry(k, (v as num).toDouble()),
    ) ?? {};
    return {
      '1': income.values.fold(0.0, (a, b) => a + b) - deductions.values.fold(0.0, (a, b) => a + b),
    };
  }

  static Map<String, double> _allocateByPct(Map<String, double> values, double pct) {
    return values.map((k, v) => MapEntry(k, v * pct));
  }
}
