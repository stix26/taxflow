import { useState, useEffect, useCallback } from 'react';
import { Building2, Building, Store, Briefcase, Users, Plus, RefreshCcw, FileText, DollarSign, TrendingUp, Calendar, Percent, Landmark, Download, UserPlus, Trash2, Edit3, X, Check, Loader, Upload, Table2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

type Tab = 'shareholders' | 'depreciation' | 'payroll' | 'trial_balance' | 'returns';

const ENTITY_TYPE_CONFIG: Record<string, {
  label: string; icon: typeof Building2; gradient: string;
}> = {
  s_corporation: { label: 'S Corporation', icon: Building2, gradient: 'from-blue-500 to-blue-400' },
  c_corporation: { label: 'C Corporation', icon: Building, gradient: 'from-purple-500 to-purple-400' },
  partnership: { label: 'Partnership', icon: Users, gradient: 'from-green-500 to-green-400' },
  llc: { label: 'LLC', icon: Store, gradient: 'from-amber-500 to-amber-400' },
  sole_proprietorship: { label: 'Sole Proprietorship', icon: Briefcase, gradient: 'from-indigo-500 to-indigo-400' },
};

const entityTypes = Object.entries(ENTITY_TYPE_CONFIG).map(([type, cfg]) => ({
  type, label: cfg.label, icon: cfg.icon, gradient: cfg.gradient,
}));

const entityTypeIcons: Record<string, typeof Building2> = {};
const entityTypeGradients: Record<string, string> = {};
for (const [key, cfg] of Object.entries(ENTITY_TYPE_CONFIG)) {
  entityTypeIcons[key] = cfg.icon;
  entityTypeGradients[key] = cfg.gradient;
}

interface Shareholder {
  id: string; name: string; ownership_pct: number; stock_basis: number;
}

interface DepreciationAsset {
  id: string; asset_name: string; asset_category: string; cost_basis: number;
  depreciation_method: string; current_year_depreciation: number;
  accumulated_depreciation: number; tax_year: number;
}

interface PayrollEntry {
  id: string; employee_name: string; gross_wages: number;
  employer_ss_tax: number; employer_medicare_tax: number; futa_tax: number;
  tax_year: number; pay_period_start: string; pay_period_end: string;
}

interface TaxReturnData {
  id: string; entity_id: string; tax_year: number; return_type: string;
  status: string; total_income: number; total_deductions: number;
  taxable_income: number; total_tax: number; refund_or_owing: number;
  created_at: string;
}

interface Entity { id: string; entity_type: string; name: string; ein: string; fiscal_year_end: string; state: string; created_at: string; }

function fmt(n: number | null | undefined) { return n ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '$0.00'; }

const engineApi = {
  async get(path: string) {
    const token = localStorage.getItem('token');
    const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) { const e = await res.json().catch(() => ({ error: `HTTP ${res.status}` })); throw new Error(e.error || `HTTP ${res.status}`); }
    const body = await res.json();
    return body.data;
  },
  async post(path: string, data?: any) {
    const token = localStorage.getItem('token');
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: data ? JSON.stringify(data) : undefined,
    });
    if (!res.ok) { const e = await res.json().catch(() => ({ error: `HTTP ${res.status}` })); throw new Error(e.error || `HTTP ${res.status}`); }
    const body = await res.json();
    return body.data;
  },
  async del(path: string) {
    const token = localStorage.getItem('token');
    const res = await fetch(path, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Delete failed');
    return (await res.json()).data;
  },
};

export default function Entities() {
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [tab, setTab] = useState<Tab>('shareholders');
  const [taxYear, setTaxYear] = useState('2025');
  const [showNewEntity, setShowNewEntity] = useState(false);
  const [entityType, setEntityType] = useState('s_corporation');
  const [entityName, setEntityName] = useState('');
  const [entityEin, setEntityEin] = useState('');
  const [entityState, setEntityState] = useState('');
  const [entityFiscalYear, setEntityFiscalYear] = useState('12-31');
  const [submitting, setSubmitting] = useState(false);
  const [showAddSH, setShowAddSH] = useState(false);
  const [showAddDepr, setShowAddDepr] = useState(false);
  const [showAddPay, setShowAddPay] = useState(false);
  const [computing, setComputing] = useState(false);

  const [shareholders, setShareholders] = useState<Shareholder[]>([]);
  const [depreciations, setDepreciations] = useState<DepreciationAsset[]>([]);
  const [payrolls, setPayrolls] = useState<PayrollEntry[]>([]);
  const [returns, setReturns] = useState<TaxReturnData[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  const [shName, setShName] = useState('');
  const [shPct, setShPct] = useState('');
  const [shBasis, setShBasis] = useState('');
  const [deprName, setDeprName] = useState('');
  const [deprCost, setDeprCost] = useState('');
  const [deprLife, setDeprLife] = useState('5');
  const [deprMethod, setDeprMethod] = useState('straight_line');
  const [deprCategory, setDeprCategory] = useState('equipment');
  const [deprDate, setDeprDate] = useState('');
  const [payName, setPayName] = useState('');
  const [payWages, setPayWages] = useState('');
  const [payStart, setPayStart] = useState('');
  const [payEnd, setPayEnd] = useState('');
  const [tbCsv, setTbCsv] = useState('');
  const loadEntities = async () => {
    setLoading(true); setError('');
    try {
      const data = await engineApi.get('/engine/entities');
      setEntities(Array.isArray(data) ? data : []);
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  const loadShareholders = async (eid: string) => {
    setLoadingTab(true);
    try { setShareholders(await engineApi.get(`/engine/entities/${eid}/shareholders`) ?? []); }
    catch (err: any) { setError(err.message); }
    finally { setLoadingTab(false); }
  };

  const loadDepreciations = async (eid: string) => {
    setLoadingTab(true);
    try { setDepreciations(await engineApi.get(`/engine/entities/${eid}/depreciation?tax_year=${taxYear}`) ?? []); }
    catch (err: any) { setError(err.message); }
    finally { setLoadingTab(false); }
  };

  const loadPayrolls = async (eid: string) => {
    setLoadingTab(true);
    try { setPayrolls(await engineApi.get(`/engine/entities/${eid}/payroll?tax_year=${taxYear}`) ?? []); }
    catch (err: any) { setError(err.message); }
    finally { setLoadingTab(false); }
  };

  const loadReturns = async (eid: string) => {
    setLoadingTab(true);
    try { setReturns(await engineApi.get(`/engine/entities/${eid}/returns?tax_year=${taxYear}`) ?? []); }
    catch (err: any) { setError(err.message); }
    finally { setLoadingTab(false); }
  };

  useEffect(() => { loadEntities(); }, []);

  useEffect(() => {
    if (!selectedEntity) return;
    if (tab === 'shareholders') loadShareholders(selectedEntity.id);
    else if (tab === 'depreciation') loadDepreciations(selectedEntity.id);
    else if (tab === 'payroll') loadPayrolls(selectedEntity.id);
    else if (tab === 'returns') loadReturns(selectedEntity.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEntity?.id, tab, taxYear]);

  const lastReturn = returns.length > 0 ? returns[0] : null;

  const computed = selectedEntity ? {
    shareholderCount: shareholders.length,
    totalCapital: shareholders.reduce((s, sh) => s + (sh.stock_basis || 0), 0),
    depreciationTotal: depreciations.reduce((s, d) => s + (d.current_year_depreciation || 0), 0),
    payrollTotal: payrolls.reduce((s, p) => s + (p.gross_wages || 0), 0),
    income: lastReturn?.total_income ?? 0,
    deductions: lastReturn?.total_deductions ?? 0,
    taxable: lastReturn?.taxable_income ?? 0,
    tax: lastReturn?.total_tax ?? 0,
  } : null;

  const handleCreateEntity = async () => {
    if (!entityName.trim()) return;
    setSubmitting(true); setError('');
    try {
      await engineApi.post('/engine/entities', {
        entity_type: entityType, name: entityName.trim(), ein: entityEin.trim(),
        state: entityState.trim(), fiscal_year_end: entityFiscalYear,
      });
      setShowNewEntity(false); setEntityName(''); setEntityEin(''); setEntityState('');
      setEntityFiscalYear('12-31');
      await loadEntities();
    } catch (err: any) { setError(err.message); }
    finally { setSubmitting(false); }
  };

  const deleteEntity = async (id: string) => {
    if (!confirm('Delete this entity?')) return;
    try {
      await engineApi.del(`/engine/entities/${id}`);
      if (selectedEntity?.id === id) setSelectedEntity(null);
      await loadEntities();
    } catch (err: any) { setError(err.message); }
  };

  const handleAddShareholder = async () => {
    if (!shName.trim() || !shPct) return;
    try {
      setError('');
      await engineApi.post(`/engine/entities/${selectedEntity!.id}/shareholders`, {
        name: shName.trim(),
        ownership_pct: parseFloat(shPct),
        stock_basis: parseFloat(shBasis || '0'),
      });
      setShowAddSH(false); setShName(''); setShPct(''); setShBasis('');
      await loadShareholders(selectedEntity!.id);
    } catch (err: any) { setError(err.message); }
  };

  const handleAddDepreciation = async () => {
    if (!deprName.trim() || !deprCost || !deprDate) return;
    try {
      setError('');
      const placed = new Date(deprDate).toISOString();
      await engineApi.post(`/engine/entities/${selectedEntity!.id}/depreciation`, {
        asset_name: deprName.trim(),
        asset_category: deprCategory,
        placed_in_service: placed,
        cost_basis: parseFloat(deprCost),
        depreciation_method: deprMethod,
        useful_life_years: parseInt(deprLife),
        tax_year: parseInt(taxYear),
      });
      setShowAddDepr(false); setDeprName(''); setDeprCost(''); setDeprDate('');
      await loadDepreciations(selectedEntity!.id);
    } catch (err: any) { setError(err.message); }
  };

  const handleAddPayroll = async () => {
    if (!payName.trim() || !payWages || !payStart || !payEnd) return;
    try {
      setError('');
      await engineApi.post(`/engine/entities/${selectedEntity!.id}/payroll`, {
        employee_name: payName.trim(),
        gross_wages: parseFloat(payWages),
        pay_period_start: new Date(payStart).toISOString(),
        pay_period_end: new Date(payEnd).toISOString(),
        tax_year: parseInt(taxYear),
      });
      setShowAddPay(false); setPayName(''); setPayWages(''); setPayStart(''); setPayEnd('');
      await loadPayrolls(selectedEntity!.id);
    } catch (err: any) { setError(err.message); }
  };

  const handleComputeReturn = async () => {
    if (!selectedEntity) return;
    setComputing(true); setError('');
    try {
      await engineApi.post(`/engine/entities/${selectedEntity.id}/compute`, {
        tax_year: parseInt(taxYear),
      });
      await loadReturns(selectedEntity.id);
    } catch (err: any) { setError(err.message); }
    finally { setComputing(false); }
  };

  const handleUploadTrialBalance = async () => {
    if (!selectedEntity || !tbCsv.trim()) return;
    setError(''); setLoadingTab(true);
    try {
      const lines = tbCsv.trim().split('\n');
      const entries = lines.map(line => {
        const [account_id, account_name, balance, period = 'end'] = line.split(',').map(s => s.trim());
        return { account_id, account_name, balance: parseFloat(balance), period, tax_year: parseInt(taxYear) };
      });
      await engineApi.post(`/engine/entities/${selectedEntity.id}/trial-balance`, { entries });
      setTbCsv('');
      alert(`Uploaded ${entries.length} trial balance entries for ${taxYear}`);
    } catch (err: any) { setError(err.message); }
    finally { setLoadingTab(false); }
  };

  const handleExportExcel = useCallback(async () => {
    const wb = XLSX.utils.book_new();

    // Entities sheet
    const entityRows = entities.map(e => ({
      Name: e.name,
      Type: e.entity_type,
      EIN: e.ein || 'N/A',
      State: e.state || 'N/A',
      'Fiscal Year End': e.fiscal_year_end || '12-31',
      Created: e.created_at || '',
    }));
    const entityWs = XLSX.utils.json_to_sheet(entityRows);
    XLSX.utils.book_append_sheet(wb, entityWs, 'Entities');

    // Detail sheets for each entity
    for (const e of entities) {
      try {
        const [shs, deps, , rets] = await Promise.all([
          engineApi.get(`/engine/entities/${e.id}/shareholders`).catch(() => []),
          engineApi.get(`/engine/entities/${e.id}/depreciation?tax_year=${taxYear}`).catch(() => []),
          engineApi.get(`/engine/entities/${e.id}/payroll?tax_year=${taxYear}`).catch(() => []),
          engineApi.get(`/engine/entities/${e.id}/returns?tax_year=${taxYear}`).catch(() => []),
        ]);

        if (Array.isArray(shs) && shs.length > 0) {
          const ws = XLSX.utils.json_to_sheet(shs.map((s: any) => ({
            Name: s.name, 'Ownership %': s.ownership_pct, 'Stock Basis': s.stock_basis,
          })));
          XLSX.utils.book_append_sheet(wb, ws, `${e.name.slice(0, 20)}-SH`);
        }
        if (Array.isArray(deps) && deps.length > 0) {
          const ws = XLSX.utils.json_to_sheet(deps.map((d: any) => ({
            Asset: d.asset_name, Cost: d.cost_basis, Method: d.depreciation_method,
            'Current Depr': d.current_year_depreciation, 'Accum Depr': d.accumulated_depreciation,
          })));
          XLSX.utils.book_append_sheet(wb, ws, `${e.name.slice(0, 20)}-Depr`);
        }
        if (Array.isArray(rets) && rets.length > 0) {
          const ws = XLSX.utils.json_to_sheet(rets.map((r: any) => ({
            Year: r.tax_year, Type: r.return_type, Status: r.status,
            Income: r.total_income, Deductions: r.total_deductions,
            'Taxable Income': r.taxable_income, Tax: r.total_tax, 'Refund/Owing': r.refund_or_owing,
          })));
          XLSX.utils.book_append_sheet(wb, ws, `${e.name.slice(0, 20)}-Returns`);
        }
      } catch { /* skip entity sheets on error */ }
    }

    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([buf]), `TaxFlow-Entities-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }, [entities, taxYear]);

  const handleGenerateK1 = async (ret: TaxReturnData) => {
    if (!selectedEntity) return;
    try {
      setError('');
      await engineApi.post(`/engine/entities/${selectedEntity.id}/returns/${ret.id}/k1s`);
      await loadReturns(selectedEntity.id);
    } catch (err: any) { setError(err.message); }
  };

  const handleViewK1s = async (ret: TaxReturnData) => {
    if (!selectedEntity) return;
    try {
      const k1s = await engineApi.get(`/engine/entities/${selectedEntity.id}/returns/${ret.id}/k1s`);
      if (!k1s || k1s.length === 0) {
        setError('No K-1s generated yet. Click "Generate K-1s" first.');
        return;
      }
      alert(`K-1s generated for ${k1s.length} shareholder(s). Download feature coming soon.`);
    } catch (err: any) { setError(err.message); }
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1600&q=85" alt="" className="absolute inset-0 w-full h-full object-cover opacity-10" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Entities</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Manage your business entities, shareholders, depreciation, payroll, and tax returns</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {error && <div className="alert-error animate-fade-in flex items-center gap-2"><span>⚠️</span> {error}</div>}

      {/* Create Entity Form */}
      {showNewEntity && (
        <div className="card overflow-hidden animate-slide-down">
          <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
                <Plus className="w-3.5 h-3.5 text-green-600" />
              </div>
              New Entity
            </h3>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">Entity Type</label>
              <div className="flex flex-wrap gap-2">
                {entityTypes.map(et => (
                  <button key={et.type} onClick={() => setEntityType(et.type)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${entityType === et.type ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-sm' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'}`}>
                    <et.icon className={`w-4 h-4 ${entityType === et.type ? 'text-primary-600' : 'text-gray-400'}`} />
                    {et.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Entity Name</label>
              <input type="text" className="input" placeholder="Acme Corp" value={entityName} onChange={e => setEntityName(e.target.value)} required />
            </div>
            <div>
              <label className="label">EIN</label>
              <input type="text" className="input" placeholder="XX-XXXXXXX" value={entityEin} onChange={e => setEntityEin(e.target.value)} />
            </div>
            <div>
              <label className="label">State</label>
              <input type="text" className="input" placeholder="Delaware" value={entityState} onChange={e => setEntityState(e.target.value)} />
            </div>
            <div>
              <label className="label">Fiscal Year End</label>
              <input type="text" className="input" placeholder="12-31" value={entityFiscalYear} onChange={e => setEntityFiscalYear(e.target.value)} />
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button onClick={handleCreateEntity} disabled={submitting || !entityName.trim()} className="btn-primary px-6 py-2.5 text-sm">
                {submitting ? <><Loader className="w-4 h-4 animate-spin" /> Creating...</> : <><Plus className="w-4 h-4" /> Create Entity</>}
              </button>
              <button onClick={() => setShowNewEntity(false)} className="btn-secondary px-5 py-2.5 text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Entity List */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
            </div>
            Your Entities ({entities.length})
          </h3>
          <div className="flex gap-2">
            <button onClick={loadEntities} className="btn-ghost btn-sm"><RefreshCcw className="w-4 h-4" /></button>
            {entities.length > 0 && <button onClick={handleExportExcel} className="btn-ghost btn-sm"><Table2 className="w-4 h-4" /></button>}
            <button onClick={() => setShowNewEntity(true)} className="btn-primary btn-sm"><Plus className="w-4 h-4" /> New Entity</button>
          </div>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-8 h-8 border-3 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : entities.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-4">
                <Building2 className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">No entities yet</p>
              <p className="text-xs text-gray-400 mt-1">Create your first entity to get started</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {entities.map((entity) => {
                const Icon = entityTypeIcons[entity.entity_type] || Building2;
                const gradient = entityTypeGradients[entity.entity_type] || 'from-gray-500 to-gray-400';
                return (
                  <div key={entity.id}
                    className={`p-5 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md group ${selectedEntity?.id === entity.id ? 'border-primary-500 bg-primary-50/50 shadow-sm' : 'border-gray-100 hover:border-blue-200 hover:bg-blue-50/30'}`}
                    onClick={() => setSelectedEntity(entity)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm`}>
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{entity.name}</p>
                          <p className="text-xs text-gray-500">{ENTITY_TYPE_CONFIG[entity.entity_type]?.label || entity.entity_type} · EIN: {entity.ein || 'N/A'}</p>
                        </div>
                      </div>
                      <button onClick={e => { e.stopPropagation(); deleteEntity(entity.id); }} className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-600 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Landmark className="w-3 h-3" /> {entity.state || 'N/A'}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> FY: {entity.fiscal_year_end || '12-31'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
          )}
        </div>
      </div>

      {/* Entity Details */}
      {selectedEntity && computed && (
        <div className="space-y-6 animate-fade-in">
          {/* Entity Overview */}
          <div className="card overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                </div>
                {selectedEntity.name} — Overview
              </h3>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-gray-500"><Calendar className="w-3.5 h-3.5 inline mr-1" />FY: {selectedEntity.fiscal_year_end || '12-31'}</span>
                <div className="flex gap-1">
                  <button className="btn-ghost btn-sm"><Edit3 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="stat-card">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center">
                      <DollarSign className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <p className="stat-label">Gross Income</p>
                  <p className="stat-value">{lastReturn ? fmt(computed.income) : '—'}</p>
                </div>
                <div className="stat-card">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-400 flex items-center justify-center">
                      <Percent className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <p className="stat-label">Deductions</p>
                  <p className="stat-value">{lastReturn ? fmt(computed.deductions) : '—'}</p>
                </div>
                <div className="stat-card">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-400 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <p className="stat-label">Taxable Income</p>
                  <p className="stat-value">{lastReturn ? fmt(computed.taxable) : '—'}</p>
                </div>
                <div className="stat-card">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-400 flex items-center justify-center">
                      <Landmark className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <p className="stat-label">Est. Tax</p>
                  <p className="stat-value">{lastReturn ? fmt(computed.tax) : '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="card overflow-hidden">
            <div className="px-6 py-3 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex gap-1">
                {(['shareholders', 'depreciation', 'payroll', 'trial_balance', 'returns'] as Tab[]).map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-all capitalize ${tab === t ? 'bg-white text-primary-600 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'}`}
                  >
                    {t === 'shareholders' ? <><Users className="w-3.5 h-3.5 inline mr-1" /> Shareholders</> :
                     t === 'depreciation' ? <><DollarSign className="w-3.5 h-3.5 inline mr-1" /> Depreciation</> :
                     t === 'payroll' ? <><Briefcase className="w-3.5 h-3.5 inline mr-1" /> Payroll</> :
                     t === 'trial_balance' ? <><FileText className="w-3.5 h-3.5 inline mr-1" /> Trial Balance</> :
                     <><FileText className="w-3.5 h-3.5 inline mr-1" /> Returns</>}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6">
              {/* Shareholders Tab */}
              {tab === 'shareholders' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">{computed.shareholderCount} shareholder{computed.shareholderCount !== 1 ? 's' : ''} · {fmt(computed.totalCapital)} total basis</p>
                    <button onClick={() => setShowAddSH(!showAddSH)} className="btn-primary btn-sm">
                      {showAddSH ? <><X className="w-4 h-4" /> Cancel</> : <><UserPlus className="w-4 h-4" /> Add Shareholder</>}
                    </button>
                  </div>

                  {showAddSH && (
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input type="text" className="input text-sm" placeholder="Full name" value={shName} onChange={e => setShName(e.target.value)} />
                        <input type="number" className="input text-sm" placeholder="Ownership %" value={shPct} onChange={e => setShPct(e.target.value)} step="0.01" min="0" max="100" />
                        <input type="number" className="input text-sm" placeholder="Stock basis $" value={shBasis} onChange={e => setShBasis(e.target.value)} step="0.01" min="0" />
                      </div>
                      <button onClick={handleAddShareholder} disabled={!shName.trim() || !shPct} className="btn-primary btn-sm">
                        <Check className="w-4 h-4" /> Save Shareholder
                      </button>
                    </div>
                  )}

                  {loadingTab ? (
                    <div className="flex justify-center py-6"><Loader className="w-6 h-6 animate-spin text-primary-500" /></div>
                  ) : shareholders.length > 0 ? (
                    <table className="w-full text-sm">
                      <thead><tr className="border-b text-left text-gray-500"><th className="pb-2 font-medium">Name</th><th className="pb-2 font-medium">Ownership</th><th className="pb-2 font-medium">Stock Basis</th></tr></thead>
                      <tbody className="divide-y">
                        {shareholders.map(sh => (
                          <tr key={sh.id} className="hover:bg-gray-50">
                            <td className="py-2.5">{sh.name}</td>
                            <td className="py-2.5">{sh.ownership_pct}%</td>
                            <td className="py-2.5">{fmt(sh.stock_basis)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center py-8 text-center">
                      <Users className="w-10 h-10 text-gray-300 mb-2" />
                      <p className="text-sm text-gray-500">No shareholders added yet</p>
                    </div>
                  )}
                </div>
              )}

              {/* Depreciation Tab */}
              {tab === 'depreciation' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Current Year Depreciation: {fmt(computed.depreciationTotal)}</p>
                    <button onClick={() => setShowAddDepr(!showAddDepr)} className="btn-primary btn-sm">
                      {showAddDepr ? <><X className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> Add Asset</>}
                    </button>
                  </div>

                  {showAddDepr && (
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input type="text" className="input text-sm" placeholder="Asset name" value={deprName} onChange={e => setDeprName(e.target.value)} />
                        <input type="number" className="input text-sm" placeholder="Cost basis $" value={deprCost} onChange={e => setDeprCost(e.target.value)} step="0.01" min="0" />
                        <input type="date" className="input text-sm" value={deprDate} onChange={e => setDeprDate(e.target.value)} />
                        <input type="number" className="input text-sm" placeholder="Useful life (years)" value={deprLife} onChange={e => setDeprLife(e.target.value)} min="1" />
                        <select className="input text-sm" value={deprCategory} onChange={e => setDeprCategory(e.target.value)}>
                          <option value="equipment">Equipment</option>
                          <option value="vehicles">Vehicles</option>
                          <option value="furniture">Furniture & Fixtures</option>
                          <option value="computers">Computers & Software</option>
                          <option value="buildings">Buildings</option>
                          <option value="land_improvements">Land Improvements</option>
                        </select>
                        <select className="input text-sm" value={deprMethod} onChange={e => setDeprMethod(e.target.value)}>
                          <option value="straight_line">Straight Line</option>
                          <option value="declining_balance">Declining Balance</option>
                          <option value="macrs">MACRS</option>
                          <option value="section_179">Section 179</option>
                        </select>
                      </div>
                      <button onClick={handleAddDepreciation} disabled={!deprName.trim() || !deprCost || !deprDate} className="btn-primary btn-sm">
                        <Check className="w-4 h-4" /> Save Asset
                      </button>
                    </div>
                  )}

                  {loadingTab ? (
                    <div className="flex justify-center py-6"><Loader className="w-6 h-6 animate-spin text-primary-500" /></div>
                  ) : depreciations.length > 0 ? (
                    <table className="w-full text-sm">
                      <thead><tr className="border-b text-left text-gray-500"><th className="pb-2 font-medium">Asset</th><th className="pb-2 font-medium">Method</th><th className="pb-2 font-medium">Cost</th><th className="pb-2 font-medium">Current Depr.</th></tr></thead>
                      <tbody className="divide-y">
                        {depreciations.map(d => (
                          <tr key={d.id} className="hover:bg-gray-50">
                            <td className="py-2.5">{d.asset_name}</td>
                            <td className="py-2.5 capitalize">{d.depreciation_method.replace(/_/g, ' ')}</td>
                            <td className="py-2.5">{fmt(d.cost_basis)}</td>
                            <td className="py-2.5">{fmt(d.current_year_depreciation)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center py-8 text-center">
                      <DollarSign className="w-10 h-10 text-gray-300 mb-2" />
                      <p className="text-sm text-gray-500">No depreciation assets added yet</p>
                    </div>
                  )}
                </div>
              )}

              {/* Payroll Tab */}
              {tab === 'payroll' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Gross Wages: {fmt(computed.payrollTotal)}</p>
                    <button onClick={() => setShowAddPay(!showAddPay)} className="btn-primary btn-sm">
                      {showAddPay ? <><X className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> Add Payroll</>}
                    </button>
                  </div>

                  {showAddPay && (
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input type="text" className="input text-sm" placeholder="Employee name" value={payName} onChange={e => setPayName(e.target.value)} />
                        <input type="number" className="input text-sm" placeholder="Gross wages $" value={payWages} onChange={e => setPayWages(e.target.value)} step="0.01" min="0" />
                        <label className="text-xs text-gray-500"><span className="block mb-1">Pay period start</span>
                          <input type="date" className="input text-sm w-full" value={payStart} onChange={e => setPayStart(e.target.value)} />
                        </label>
                        <label className="text-xs text-gray-500"><span className="block mb-1">Pay period end</span>
                          <input type="date" className="input text-sm w-full" value={payEnd} onChange={e => setPayEnd(e.target.value)} />
                        </label>
                      </div>
                      <button onClick={handleAddPayroll} disabled={!payName.trim() || !payWages || !payStart || !payEnd} className="btn-primary btn-sm">
                        <Check className="w-4 h-4" /> Save Payroll
                      </button>
                    </div>
                  )}

                  {loadingTab ? (
                    <div className="flex justify-center py-6"><Loader className="w-6 h-6 animate-spin text-primary-500" /></div>
                  ) : payrolls.length > 0 ? (
                    <table className="w-full text-sm">
                      <thead><tr className="border-b text-left text-gray-500"><th className="pb-2 font-medium">Employee</th><th className="pb-2 font-medium">Period</th><th className="pb-2 font-medium">Gross Wages</th><th className="pb-2 font-medium">Employer Tax</th></tr></thead>
                      <tbody className="divide-y">
                        {payrolls.map(p => (
                          <tr key={p.id} className="hover:bg-gray-50">
                            <td className="py-2.5">{p.employee_name}</td>
                            <td className="py-2.5 text-xs">{p.pay_period_start?.slice(0, 10)} – {p.pay_period_end?.slice(0, 10)}</td>
                            <td className="py-2.5">{fmt(p.gross_wages)}</td>
                            <td className="py-2.5">{fmt((p.employer_ss_tax || 0) + (p.employer_medicare_tax || 0) + (p.futa_tax || 0))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center py-8 text-center">
                      <Briefcase className="w-10 h-10 text-gray-300 mb-2" />
                      <p className="text-sm text-gray-500">No payroll records added yet</p>
                    </div>
                  )}
                </div>
              )}

              {/* Trial Balance Tab */}
              {tab === 'trial_balance' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Upload a trial balance to enable tax computation</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-3">
                    <label className="text-xs text-gray-500 font-medium">Trial Balance CSV</label>
                    <p className="text-xs text-gray-400">Format: account_id, account_name, balance, period<br/>Prefix: 4xxx = revenue, 5xxx = cogs, 6xxx = expenses<br/><span className="text-gray-300">period: end (default) or period number</span></p>
                    <textarea
                      className="input text-sm font-mono h-32"
                      placeholder={'4000, Sales Revenue, 500000, end\n5000, Cost of Goods Sold, -300000, end\n6000, Salaries Expense, -100000, end\n6001, Rent Expense, -50000, end'}
                      value={tbCsv}
                      onChange={e => setTbCsv(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button onClick={handleUploadTrialBalance} disabled={loadingTab || !tbCsv.trim() || !selectedEntity} className="btn-primary btn-sm">
                        {loadingTab ? <Loader className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {loadingTab ? ' Uploading...' : ' Upload Trial Balance'}
                      </button>
                    </div>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
                    <strong>Need tax data?</strong> After uploading a trial balance, go to the <strong>Returns</strong> tab and click <strong>Compute Return</strong> to generate income, deductions, and tax projections.
                  </div>
                </div>
              )}

              {/* Returns Tab */}
              {tab === 'returns' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Tax Year: {taxYear}</p>
                    <div className="flex gap-2">
                      <select className="text-xs border border-gray-200 rounded-lg px-2 py-1.5" value={taxYear} onChange={e => setTaxYear(e.target.value)}>
                        {[2026, 2025, 2024, 2023, 2022].map(y => <option key={y}>{y}</option>)}
                      </select>
                      <button onClick={handleComputeReturn} disabled={computing} className="btn-primary btn-sm">
                        {computing ? <Loader className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                        {computing ? ' Computing...' : ' Compute Return'}
                      </button>
                    </div>
                  </div>

                  {loadingTab ? (
                    <div className="flex justify-center py-6"><Loader className="w-6 h-6 animate-spin text-primary-500" /></div>
                  ) : returns.length > 0 ? (
                    <table className="w-full text-sm">
                      <thead><tr className="border-b text-left text-gray-500"><th className="pb-2 font-medium">Year</th><th className="pb-2 font-medium">Type</th><th className="pb-2 font-medium">Status</th><th className="pb-2 font-medium">Income</th><th className="pb-2 font-medium">Tax</th><th className="pb-2 font-medium">Actions</th></tr></thead>
                      <tbody className="divide-y">
                        {returns.map(ret => (
                          <tr key={ret.id} className="hover:bg-gray-50">
                            <td className="py-2.5">{ret.tax_year}</td>
                            <td className="py-2.5">{ret.return_type || '—'}</td>
                            <td className="py-2.5"><span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${ret.status === 'computed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{ret.status}</span></td>
                            <td className="py-2.5">{fmt(ret.total_income)}</td>
                            <td className="py-2.5">{fmt(ret.total_tax)}</td>
                            <td className="py-2.5">
                              <div className="flex gap-1">
                                <button onClick={() => handleGenerateK1(ret)} className="btn-ghost btn-xs" title="Generate K-1s"><Download className="w-3.5 h-3.5" /> K-1</button>
                                <button onClick={() => handleViewK1s(ret)} className="btn-ghost btn-xs" title="View K-1s"><FileText className="w-3.5 h-3.5" /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex flex-col items-center py-8 text-center">
                      <FileText className="w-10 h-10 text-gray-300 mb-2" />
                      <p className="text-sm text-gray-500">No returns computed yet</p>
                      <p className="text-xs text-gray-400 mt-1">Click "Compute Return" to generate tax projections</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
