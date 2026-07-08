import { useState, useRef, useEffect } from 'react';
import { TrendingUp, PiggyBank, DollarSign, AlertCircle, Calculator, Download, RefreshCcw, Target, Lightbulb } from 'lucide-react';

type PlanningData = {
  monthly_income: number;
  monthly_expenses: number;
  current_savings: number;
  retirement_contrib: number;
  target_savings: number;
};

type Results = {
  monthly_surplus: number;
  savings_rate: number;
  months_to_target: number;
  annual_estimated_tax: number;
  effective_tax_rate: number;
  retirement_savings_gap: number;
  is_on_track: boolean;
  suggestions: string[];
};

const defaultData: PlanningData = {
  monthly_income: 6000,
  monthly_expenses: 4000,
  current_savings: 15000,
  retirement_contrib: 500,
  target_savings: 50000,
};

export default function Planning() {
  const [data, setData] = useState<PlanningData>(defaultData);
  const [results, setResults] = useState<Results | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const calculate = () => {
    const monthly_surplus = data.monthly_income - data.monthly_expenses;
    const savings_rate = data.monthly_income > 0 ? (monthly_surplus / data.monthly_income) * 100 : 0;
    const annual_income = data.monthly_income * 12;
    const std_deduction = 14600;
    const taxable_income = Math.max(0, annual_income - std_deduction);
    let tax = 0;
    if (taxable_income <= 11600) tax = taxable_income * 0.10;
    else if (taxable_income <= 47150) tax = 1160 + (taxable_income - 11600) * 0.12;
    else if (taxable_income <= 100525) tax = 5426 + (taxable_income - 47150) * 0.22;
    else if (taxable_income <= 191950) tax = 17168.50 + (taxable_income - 100525) * 0.24;
    else tax = 39110.50 + (taxable_income - 191950) * 0.32;
    const monthly_savings = Math.max(0, monthly_surplus + data.retirement_contrib);
    const months_to_target = monthly_savings > 0 ? Math.ceil((data.target_savings - data.current_savings) / monthly_savings) : Infinity;
    const retirement_savings_gap = Math.max(0, (data.monthly_income * 0.15) - data.retirement_contrib);
    const is_on_track = savings_rate >= 20 && months_to_target <= 60;

    const suggestions: string[] = [];
    if (savings_rate < 20) suggestions.push('Consider reducing expenses or increasing income to reach a 20%+ savings rate.');
    if (months_to_target > 60) suggestions.push('Your savings goal may take longer than 5 years. Consider increasing monthly contributions.');
    if (retirement_savings_gap > 0) suggestions.push(`Increase retirement contributions by $${retirement_savings_gap.toFixed(0)}/month (15% of income recommended).`);
    if (data.monthly_expenses > data.monthly_income * 0.7) suggestions.push('Your expense ratio is high. Aim to keep expenses under 70% of income for better savings.');
    if (data.retirement_contrib < 100) suggestions.push('Retirement contributions are minimal. Even $100/month can grow significantly over time.');
    if (suggestions.length === 0) suggestions.push('Great job! Your financial plan looks healthy and sustainable.');

    setResults({
      monthly_surplus,
      savings_rate,
      months_to_target,
      annual_estimated_tax: tax,
      effective_tax_rate: annual_income > 0 ? (tax / annual_income) * 100 : 0,
      retirement_savings_gap,
      is_on_track,
      suggestions,
    });
  };

  const reset = () => {
    setData(defaultData);
    setResults(null);
  };

  const copyResults = async () => {
    if (!results) return;
    const text = [
      '--- TaxFlow Financial Plan ---',
      `Monthly Surplus: $${results.monthly_surplus.toFixed(2)}`,
      `Savings Rate: ${results.savings_rate.toFixed(1)}%`,
      `Months to Target: ${results.months_to_target === Infinity ? 'N/A' : results.months_to_target}`,
      `Est. Annual Tax: $${results.annual_estimated_tax.toFixed(2)}`,
      `Effective Tax Rate: ${results.effective_tax_rate.toFixed(1)}%`,
      `On Track: ${results.is_on_track ? 'Yes' : 'No'}`,
      '',
      'Suggestions:',
      ...results.suggestions.map(s => `- ${s}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img
          src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <TrendingUp className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Financial Planning</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Plan your savings, estimate taxes, and get personalized recommendations</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <div className="card overflow-hidden stagger-children">
          <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
                <Calculator className="w-3.5 h-3.5 text-blue-600" />
              </div>
              Enter Your Details
            </h3>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="label">Monthly Income (before tax)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input type="number" min={0} step={100}
                  className="input pl-7"
                  value={data.monthly_income}
                  onChange={e => setData({ ...data, monthly_income: +e.target.value || 0 })}
                />
              </div>
            </div>
            <div>
              <label className="label">Monthly Expenses</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input type="number" min={0} step={100}
                  className="input pl-7"
                  value={data.monthly_expenses}
                  onChange={e => setData({ ...data, monthly_expenses: +e.target.value || 0 })}
                />
              </div>
            </div>
            <div>
              <label className="label">Current Savings</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input type="number" min={0} step={1000}
                  className="input pl-7"
                  value={data.current_savings}
                  onChange={e => setData({ ...data, current_savings: +e.target.value || 0 })}
                />
              </div>
            </div>
            <div>
              <label className="label">Monthly Retirement Contribution</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input type="number" min={0} step={50}
                  className="input pl-7"
                  value={data.retirement_contrib}
                  onChange={e => setData({ ...data, retirement_contrib: +e.target.value || 0 })}
                />
              </div>
            </div>
            <div>
              <label className="label">Target Savings Goal</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">$</span>
                <input type="number" min={0} step={1000}
                  className="input pl-7"
                  value={data.target_savings}
                  onChange={e => setData({ ...data, target_savings: +e.target.value || 0 })}
                />
              </div>
            </div>
            <div className="flex gap-3 pt-3">
              <button onClick={calculate} className="btn-primary flex-1 flex items-center justify-center gap-2 py-2.5">
                <Target className="w-4 h-4" /> Calculate
              </button>
              <button onClick={reset} className="btn-secondary btn-sm">
                <RefreshCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="card overflow-hidden stagger-children">
          <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
                <PiggyBank className="w-3.5 h-3.5 text-green-600" />
              </div>
              Your Financial Plan
            </h3>
          </div>
          <div className="p-6">
            {results ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="stat-card">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center">
                        <DollarSign className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="stat-label">Monthly Surplus</p>
                    <p className="stat-value text-blue-600">${results.monthly_surplus.toFixed(0)}</p>
                  </div>
                  <div className="stat-card">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-400 flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="stat-label">Savings Rate</p>
                    <p className="stat-value text-green-600">{results.savings_rate.toFixed(1)}%</p>
                  </div>
                  <div className="stat-card">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-400 flex items-center justify-center">
                        <Target className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="stat-label">Months to Target</p>
                    <p className="stat-value text-purple-600">
                      {results.months_to_target === Infinity ? '∞' : results.months_to_target}
                    </p>
                  </div>
                  <div className="stat-card">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-400 flex items-center justify-center">
                        <DollarSign className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <p className="stat-label">Est. Annual Tax</p>
                    <p className="stat-value text-amber-600">${results.annual_estimated_tax.toFixed(0)}</p>
                  </div>
                </div>

                {results.is_on_track ? (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-green-500 flex items-center justify-center shrink-0">
                      <Target className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-green-800">On Track</p>
                      <p className="text-sm text-green-600">Your savings plan is on track to meet your target.</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-amber-800">Needs Attention</p>
                      <p className="text-sm text-amber-600">Adjust your budget to get back on track.</p>
                    </div>
                  </div>
                )}

                <div>
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-500" /> Suggestions
                  </h4>
                  <ul className="space-y-2">
                    {results.suggestions.map((s, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-gray-600 bg-gray-50 rounded-lg p-3 hover:bg-blue-50 transition-colors">
                        <span className="text-blue-500 mt-0.5 shrink-0">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button onClick={copyResults} className="btn-secondary btn-sm w-full flex items-center justify-center gap-2">
                  {copied ? <>✅ Copied!</> : <><Download className="w-4 h-4" /> Copy Results</>}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center mb-4">
                  <Calculator className="w-8 h-8 text-blue-400" />
                </div>
                <p className="text-gray-500 font-medium">Enter your details and click Calculate</p>
                <p className="text-xs text-gray-400 mt-1">See your personalized financial plan</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
