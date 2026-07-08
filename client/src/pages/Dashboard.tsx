import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { useDashboardStore } from '../store/dashboardStore';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
} from 'recharts';
import {
  Building2, TrendingUp, DollarSign, FileSpreadsheet, Plus,
  ArrowRight, RotateCcw, BarChart3, Sparkles,
} from 'lucide-react';
import { engineApi, type EntityData, type TaxReturnData } from '../utils/api';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

const ENTITY_TYPE_LABELS: Record<string, string> = {
  s_corporation: 'S Corp',
  c_corporation: 'C Corp',
  partnership: 'Partnership',
  llc: 'LLC',
  sole_proprietorship: 'Sole Prop',
};

const ENTITY_TYPE_COLORS: Record<string, string> = {
  s_corporation: '#2563eb',
  c_corporation: '#7c3aed',
  partnership: '#059669',
  llc: '#d97706',
  sole_proprietorship: '#6b7280',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [entities, setEntities] = useState<EntityData[]>([]);
  const [recentReturns, setRecentReturns] = useState<TaxReturnData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const entRes = await engineApi.listEntities();
      const ents = entRes.data || [];
      setEntities(ents);

      const allReturns: TaxReturnData[] = [];
      for (const e of ents.slice(0, 5)) {
        try {
          const retRes = await engineApi.listReturns(e.id!);
          if (retRes.data) allReturns.push(...retRes.data.map(r => ({ ...r, entity_name: e.name })));
        } catch {}
      }
      allReturns.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setRecentReturns(allReturns.slice(0, 8));
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const entitiesByType = Object.keys(ENTITY_TYPE_LABELS).map(key => ({
    name: ENTITY_TYPE_LABELS[key],
    value: entities.filter(e => e.entity_type === key).length,
    color: ENTITY_TYPE_COLORS[key] || '#6b7280',
  }));

  const totalEntities = entities.length;
  const hasEntities = totalEntities > 0;
  const typeCounts = entities.reduce((acc, e) => {
    acc[e.entity_type] = (acc[e.entity_type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalReturns = recentReturns.length;
  const totalComputedIncome = recentReturns.reduce((s, r) => s + (r.total_income || 0), 0);
  const totalComputedTax = recentReturns.reduce((s, r) => s + (r.total_tax || 0), 0);
  const { widgetOrder, reorder, resetOrder } = useDashboardStore();
  const [reorderMode, setReorderMode] = useState(false);

  const onDragEnd = useCallback((result: DropResult) => {
    if (!result.destination) return;
    reorder(result.source.index, result.destination.index);
  }, [reorder]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 animate-pulse">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10 stagger-children">
        <img
          src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                Welcome back, {user?.fullName?.split(' ')[0] || 'User'}
              </h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">
                Manage your business entities and tax filings
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-6">
            <span className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
              🗓️ Tax Year 2026
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
              🏢 {totalEntities} {totalEntities === 1 ? 'Entity' : 'Entities'}
            </span>
            {totalReturns > 0 && (
              <span className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
                📊 {totalReturns} Returns
              </span>
            )}
          </div>
        </div>
        {/* Decorative gradient orbs */}
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {error && (
        <div className="alert-error flex items-center justify-between animate-fade-in">
          <span>{error}</span>
          <button onClick={loadDashboard} className="text-red-700/80 hover:text-red-700 underline text-sm font-medium">
            Retry
          </button>
        </div>
      )}

      {/* Reorder Controls */}
      <div className="flex items-center justify-end gap-2">
        <button onClick={() => setReorderMode(!reorderMode)} className={`btn-ghost btn-sm transition-all ${reorderMode ? 'text-primary-600 bg-primary-50 ring-1 ring-primary-200' : ''}`}>
          {reorderMode ? 'Done' : 'Reorder Cards'}
        </button>
        {reorderMode && <button onClick={resetOrder} className="btn-ghost btn-sm text-gray-400">Reset</button>}
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        {/* Stat Cards */}
        <Droppable droppableId="stats" direction="horizontal">
          {(provided) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger-children">
              {widgetOrder.slice(0, 4).map((wid, idx) => {
                const cards: Record<string, JSX.Element> = {
                  entities: (
                    <Draggable key="entities" draggableId="entities" index={idx} isDragDisabled={!reorderMode}>
                      {(p) => (
                        <div ref={p.innerRef} {...p.draggableProps} {...p.dragHandleProps} className={`stat-card hover:-translate-y-1 ${reorderMode ? 'ring-2 ring-primary-300 cursor-grab' : ''}`}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="stat-icon bg-gradient-to-br from-blue-50 to-blue-100"><Building2 className="w-5 h-5 text-blue-600" /></div>
                            <span className="text-3xl font-bold text-gray-900 tabular-nums">{totalEntities}</span>
                          </div>
                          <p className="stat-label font-medium">Total Entities</p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {Object.entries(typeCounts).map(([type, count]) => (
                              <span key={type} className="badge-blue text-[11px]">{ENTITY_TYPE_LABELS[type] || type}: {count}</span>
                            ))}
                            {!hasEntities && <span className="text-xs text-gray-400">No entities yet</span>}
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ),
                  returns: (
                    <Draggable key="returns" draggableId="returns" index={idx} isDragDisabled={!reorderMode}>
                      {(p) => (
                        <div ref={p.innerRef} {...p.draggableProps} {...p.dragHandleProps} className={`stat-card hover:-translate-y-1 ${reorderMode ? 'ring-2 ring-primary-300 cursor-grab' : ''}`}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="stat-icon bg-gradient-to-br from-green-50 to-green-100"><FileSpreadsheet className="w-5 h-5 text-green-600" /></div>
                            <span className="text-3xl font-bold text-gray-900 tabular-nums">{totalReturns}</span>
                          </div>
                          <p className="stat-label font-medium">Returns Filed</p>
                          {totalReturns > 0 && <p className="text-xs text-green-600 mt-2 font-medium">{totalComputedIncome > 0 ? `${formatCurrency(totalComputedIncome)} total income` : ''}</p>}
                        </div>
                      )}
                    </Draggable>
                  ),
                  tax: (
                    <Draggable key="tax" draggableId="tax" index={idx} isDragDisabled={!reorderMode}>
                      {(p) => (
                        <div ref={p.innerRef} {...p.draggableProps} {...p.dragHandleProps} className={`stat-card hover:-translate-y-1 ${reorderMode ? 'ring-2 ring-primary-300 cursor-grab' : ''}`}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="stat-icon bg-gradient-to-br from-purple-50 to-purple-100"><DollarSign className="w-5 h-5 text-purple-600" /></div>
                            <span className="text-3xl font-bold text-gray-900 tabular-nums">{formatCurrency(totalComputedTax)}</span>
                          </div>
                          <p className="stat-label font-medium">Total Tax Computed</p>
                          {totalReturns > 0 && <p className="text-xs text-purple-600 mt-2 font-medium">Across all returns</p>}
                        </div>
                      )}
                    </Draggable>
                  ),
                  types: (
                    <Draggable key="types" draggableId="types" index={idx} isDragDisabled={!reorderMode}>
                      {(p) => (
                        <div ref={p.innerRef} {...p.draggableProps} {...p.dragHandleProps} className={`stat-card hover:-translate-y-1 ${reorderMode ? 'ring-2 ring-primary-300 cursor-grab' : ''}`}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="stat-icon bg-gradient-to-br from-amber-50 to-amber-100"><TrendingUp className="w-5 h-5 text-amber-600" /></div>
                            <span className="text-3xl font-bold text-gray-900 tabular-nums">{hasEntities ? `${Object.keys(typeCounts).length}` : '—'}</span>
                          </div>
                          <p className="stat-label font-medium">Entity Types</p>
                          {hasEntities && <p className="text-xs text-amber-600 mt-2 font-medium">{Object.keys(typeCounts).length} of 5 types used</p>}
                        </div>
                      )}
                    </Draggable>
                  ),
                };
                return cards[wid] || null;
              })}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
                <BarChart3 className="w-3.5 h-3.5 text-primary-600" />
              </div>
              Overview
            </h2>
            {hasEntities ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="h-64">
                  <p className="text-sm text-gray-500 mb-2 font-medium">Entity Distribution</p>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={entitiesByType.filter(e => e.value > 0)}
                        cx="50%" cy="50%" innerRadius={50} outerRadius={90}
                        paddingAngle={3} dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine
                      >
                        {entitiesByType.filter(e => e.value > 0).map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => [v, 'Entities']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  <p className="text-sm text-gray-500 mb-2 font-medium">Entity Breakdown</p>
                  {entitiesByType.filter(e => e.value > 0).map(entry => (
                    <div key={entry.name} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-sm text-gray-600 flex-1">{entry.name}</span>
                      <span className="text-sm font-semibold text-gray-900">{entry.value}</span>
                    </div>
                  ))}
                  <div className="pt-3 mt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between px-2">
                      <span className="text-sm font-medium text-gray-500">Total</span>
                      <span className="text-lg font-bold text-gray-900">{totalEntities}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
                  <Building2 className="w-10 h-10 text-gray-300" />
                </div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No entities yet</h3>
                <p className="text-sm text-gray-400 mb-8 max-w-md mx-auto leading-relaxed">
                  Create your first business entity to start tracking S Corps, C Corps, Partnerships, and more.
                </p>
                <Link to="/entities" className="btn-primary btn-lg inline-flex items-center gap-2 animate-pulse-glow">
                  <Plus className="w-5 h-5" />
                  Create Your First Entity
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              </div>
              Quick Actions
            </h2>
            <div className="space-y-3">
              <Link
                to="/entities"
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-r from-blue-50 to-blue-50/50 hover:from-blue-100 hover:to-blue-50 transition-all duration-200 group border border-blue-100/50"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center shadow-md shadow-blue-500/20">
                  <Plus className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-blue-700">New Entity</p>
                  <p className="text-xs text-blue-500">Create S Corp, C Corp, or more</p>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-400 group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                to="/entities"
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-r from-green-50 to-green-50/50 hover:from-green-100 hover:to-green-50 transition-all duration-200 group border border-green-100/50"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-400 flex items-center justify-center shadow-md shadow-green-500/20">
                  <FileSpreadsheet className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-green-700">Compute Return</p>
                  <p className="text-xs text-green-500">Run tax computation</p>
                </div>
                <ArrowRight className="w-4 h-4 text-green-400 group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                to="/planning"
                className="flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-r from-purple-50 to-purple-50/50 hover:from-purple-100 hover:to-purple-50 transition-all duration-200 group border border-purple-100/50"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-400 flex items-center justify-center shadow-md shadow-purple-500/20">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-purple-700">Tax Planning</p>
                  <p className="text-xs text-purple-500">Depreciation & payroll tools</p>
                </div>
                <ArrowRight className="w-4 h-4 text-purple-400 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Entity Types</h2>
            <div className="space-y-2.5">
              {Object.entries(ENTITY_TYPE_LABELS).map(([key, label]) => (
                <div key={key} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: ENTITY_TYPE_COLORS[key] }} />
                  <span className="text-sm text-gray-600 flex-1">{label}</span>
                  <span className="text-sm font-semibold text-gray-900 tabular-nums">{typeCounts[key] || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Returns Table */}
      {recentReturns.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
                <FileSpreadsheet className="w-3.5 h-3.5 text-primary-600" />
              </div>
              Recent Returns
            </h2>
            <Link to="/entities" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 group">
              View All <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
          <div className="table-container">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Entity</th>
                  <th>Year</th>
                  <th>Type</th>
                  <th className="text-right">Income</th>
                  <th className="text-right">Tax</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentReturns.slice(0, 5).map((ret) => (
                  <tr key={ret.id}>
                    <td className="font-medium">{(ret as any).entity_name || ret.id.slice(0, 8)}</td>
                    <td>{ret.tax_year}</td>
                    <td><span className="badge-gray">{ret.return_type}</span></td>
                    <td className="text-right font-medium tabular-nums">{formatCurrency(ret.total_income)}</td>
                    <td className="text-right text-red-600 font-medium tabular-nums">{formatCurrency(ret.total_tax)}</td>
                    <td>
                      <span className={ret.status === 'completed' ? 'badge-green' : 'badge-amber'}>
                        {ret.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Refresh */}
      <div className="text-center">
        <button
          onClick={loadDashboard}
          className="btn-secondary btn-sm inline-flex items-center gap-2"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Refresh Dashboard
        </button>
      </div>
    </div>
  );
}
