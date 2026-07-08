import { useState, useCallback, useEffect } from 'react';
import { Building2, CreditCard, Globe, Mail, Phone, MapPin, Trash2, Edit3, Plus, RefreshCcw, X, Loader } from 'lucide-react';

interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: string;
  memberCount: number;
  created_at: string;
}

export default function OrganizationSettings() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [creating, setCreating] = useState(false);

  const loadOrgs = useCallback(async () => {
    setError(''); setLoading(true);
    try {
      const { orgApi } = await import('../utils/api');
      const data = await orgApi.list();
      setOrgs(data.organizations as unknown as Organization[]);
    } catch (err: any) { setError(err.message || 'Failed to load organizations');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadOrgs(); }, [loadOrgs]);

  const handleCreateOrg = async () => {
    if (!newOrgName.trim()) return;
    setCreating(true); setError('');
    try {
      const { orgApi } = await import('../utils/api');
      await orgApi.create(newOrgName.trim());
      setShowCreate(false); setNewOrgName('');
      await loadOrgs();
    } catch (err: any) { setError(err.message); }
    finally { setCreating(false); }
  };

  const handleDeleteOrg = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setError('');
    try {
      const { orgApi } = await import('../utils/api');
      await orgApi.delete(id);
      await loadOrgs();
    } catch (err: any) { setError(err.message); }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 animate-pulse">Loading organizations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <Building2 className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Organizations</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Manage your organizations, teams, and billing</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {error && <div className="alert-error animate-fade-in flex items-center gap-2"><span>⚠️</span> {error}</div>}

      {/* Create Organization Form */}
      {showCreate && (
        <div className="card overflow-hidden animate-slide-down">
          <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
                <Plus className="w-3.5 h-3.5 text-green-600" />
              </div>
              New Organization
            </h3>
            <button onClick={() => setShowCreate(false)} className="btn-ghost btn-sm"><X className="w-4 h-4" /></button>
          </div>
          <div className="p-6">
            <label className="label">Organization Name</label>
            <input
              type="text"
              className="input"
              placeholder="My Company, Inc."
              value={newOrgName}
              onChange={e => setNewOrgName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreateOrg()}
              autoFocus
            />
            <div className="flex gap-3 mt-6">
              <button onClick={handleCreateOrg} disabled={creating || !newOrgName.trim()} className="btn-primary px-6 py-2.5 text-sm">
                {creating ? <><Loader className="w-4 h-4 animate-spin" /> Creating...</> : <><Plus className="w-4 h-4" /> Create Organization</>}
              </button>
              <button onClick={() => setShowCreate(false)} className="btn-secondary px-5 py-2.5 text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Organizations List */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
            </div>
            Your Organizations
          </h3>
          <div className="flex gap-2">
            <button onClick={loadOrgs} className="btn-ghost btn-sm"><RefreshCcw className="w-4 h-4" /></button>
            <button onClick={() => setShowCreate(true)} className="btn-primary btn-sm"><Plus className="w-4 h-4" /> New</button>
          </div>
        </div>
        <div className="p-6">
          {orgs.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-4">
                <Building2 className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">No organizations yet</p>
              <p className="text-xs text-gray-400 mt-1">Create your first organization to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orgs.map((org) => (
                <div key={org.id} className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center shadow-sm">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{org.name}</p>
                      <p className="text-xs text-gray-500">{org.slug} · {org.memberCount} member{org.memberCount !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="btn-ghost btn-sm"><Edit3 className="w-4 h-4" /></button>
                    <button onClick={() => handleDeleteOrg(org.id, org.name)} className="btn-ghost btn-sm text-red-500 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Billing */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
              <CreditCard className="w-3.5 h-3.5 text-green-600" />
            </div>
            Billing & Plan
          </h3>
        </div>
        <div className="p-6">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-400 flex items-center justify-center shrink-0 shadow-sm">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-blue-800">Free Plan</p>
              <p className="text-sm text-blue-600 mt-0.5">You're on the Free plan. Upgrade to unlock premium features.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Contact Info */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center">
              <Globe className="w-3.5 h-3.5 text-purple-600" />
            </div>
            Contact Information
          </h3>
        </div>
        <div className="p-6 space-y-3">
          <div className="flex items-center gap-3 text-sm text-gray-600 p-3 rounded-lg hover:bg-gray-50 transition-colors">
            <Mail className="w-4 h-4 text-gray-400" /> support@taxflow.app
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-600 p-3 rounded-lg hover:bg-gray-50 transition-colors">
            <Phone className="w-4 h-4 text-gray-400" /> (555) 123-4567
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-600 p-3 rounded-lg hover:bg-gray-50 transition-colors">
            <MapPin className="w-4 h-4 text-gray-400" /> 123 Tax Lane, Financial District, NY 10005
          </div>
        </div>
      </div>
    </div>
  );
}
