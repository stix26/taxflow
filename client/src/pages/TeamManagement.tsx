import { useState, useCallback, useEffect } from 'react';
import { Users, UserPlus, Mail, Trash2, RefreshCcw, Crown } from 'lucide-react';

interface TeamMember {
  id: string;
  email: string;
  role: string;
  full_name: string;
  joined_at?: string;
}

export default function TeamManagement() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);

  const loadMembers = useCallback(async () => {
    setError(''); setLoading(true);
    try {
      const { orgApi } = await import('../utils/api');
      const orgsRes = await orgApi.list();
      const orgs = orgsRes.organizations;
      if (!orgs || orgs.length === 0) {
        setMembers([]); setOrgId(null); return;
      }
      const oid = orgs[0].id;
      setOrgId(oid);
      const orgData = await orgApi.get(oid);
      setMembers(orgData.members || []);
    } catch (err: any) { setError(err.message || 'Failed to load team members');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadMembers(); }, [loadMembers]);

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !orgId) return;
    setError(''); setInviting(true);
    try {
      const { orgApi } = await import('../utils/api');
      await orgApi.inviteMember(orgId, inviteEmail.trim(), inviteRole);
      setInviteEmail('');
      await loadMembers();
    } catch (err: any) { setError(err.message || 'Failed to invite member');
    } finally { setInviting(false); }
  };

  const handleRemove = async (memberId: string) => {
    if (!confirm('Remove this member?') || !orgId) return;
    try {
      const { orgApi } = await import('../utils/api');
      await orgApi.removeMember(orgId, memberId);
      await loadMembers();
    } catch (err: any) { setError(err.message || 'Failed to remove member'); }
  };

  const handleRoleChange = async (memberId: string, newRole: string) => {
    if (!orgId) return;
    try {
      const { orgApi } = await import('../utils/api');
      await orgApi.updateMember(orgId, memberId, newRole);
      await loadMembers();
    } catch (err: any) { setError(err.message || 'Failed to update role'); }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 animate-pulse">Loading team...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img
          src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <Users className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Team Management</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Invite and manage your team members</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {error && <div className="alert-error animate-fade-in flex items-center gap-2"><span>⚠️</span> {error}</div>}

      {/* Invite Form */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center">
              <UserPlus className="w-3.5 h-3.5 text-purple-600" />
            </div>
            Invite Member
          </h3>
        </div>
        <div className="p-6">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="label">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="email" className="input pl-9" placeholder="colleague@example.com" 
                  value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input min-w-[130px]" value={inviteRole} onChange={e => setInviteRole(e.target.value)}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button onClick={handleInvite} disabled={inviting || !inviteEmail.trim()} className="btn-primary btn-sm">
              {inviting ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending</> : <><UserPlus className="w-4 h-4" /> Invite</>}
            </button>
          </div>
        </div>
      </div>

      {/* Members */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-blue-600" />
            </div>
            Team Members ({members.length})
          </h3>
          <button onClick={loadMembers} className="btn-ghost btn-sm"><RefreshCcw className="w-4 h-4" /></button>
        </div>
        <div className="p-6">
          {members.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">No team members yet</p>
              <p className="text-xs text-gray-400 mt-1">Invite members to collaborate</p>
            </div>
          ) : (
            <div className="space-y-2">
              {members.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-400 flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                      {member.full_name ? member.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '?'}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                        {member.full_name || 'Unnamed'}
                        {member.role === 'admin' && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                      </p>
                      <p className="text-xs text-gray-500">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white hover:border-gray-300 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      value={member.role}
                      onChange={e => handleRoleChange(member.id, e.target.value)}
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button onClick={() => handleRemove(member.id)} className="btn-ghost btn-sm text-red-500 hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
