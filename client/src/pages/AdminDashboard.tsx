import { useEffect, useState, useCallback } from 'react';
import { Shield, Users, Building2, Activity, TrendingUp, DollarSign, RefreshCcw } from 'lucide-react';

type AdminStats = {
  total_users: number;
  total_organizations: number;
  total_calculations: number;
  total_documents: number;
  total_audit_events: number;
  total_api_keys: number;
  total_webhooks: number;
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats>({
    total_users: 0, total_organizations: 0, total_calculations: 0, total_documents: 0,
    total_audit_events: 0, total_api_keys: 0, total_webhooks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadStats = useCallback(async (background = false) => {
    if (!background) { setError(''); setLoading(true); }
    else { setRefreshing(true); }
    try {
      const { adminApi } = await import('../utils/api');
      const data = await adminApi.stats();
      setStats(data.stats);
    } catch (err: any) { setError(err.message || 'Failed to load admin stats');
    } finally { if (!background) setLoading(false); else setRefreshing(false); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 animate-pulse">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img
          src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Admin Dashboard</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">System overview and management</p>
            </div>
          </div>
          <button onClick={() => loadStats(true)} disabled={refreshing} className="relative mt-4 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl text-white text-sm transition-all flex items-center gap-2 border border-white/10 disabled:opacity-50">
            <RefreshCcw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {error && <div className="alert-error animate-fade-in flex items-center gap-2"><span>⚠️</span> {error}</div>}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Total Users</p>
              <p className="stat-value">{stats.total_users.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center shadow-sm">
              <Users className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Organizations</p>
              <p className="stat-value">{stats.total_organizations.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-purple-400 flex items-center justify-center shadow-sm">
              <Building2 className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Calculations</p>
              <p className="stat-value">{stats.total_calculations.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-green-400 flex items-center justify-center shadow-sm">
              <Activity className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Documents</p>
              <p className="stat-value">{stats.total_documents.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-amber-400 flex items-center justify-center shadow-sm">
              <Activity className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">Audit Events</p>
              <p className="stat-value">{stats.total_audit_events.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-400 flex items-center justify-center shadow-sm">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="stat-label">API Keys</p>
              <p className="stat-value">{stats.total_api_keys.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-purple-400 flex items-center justify-center shadow-sm">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
