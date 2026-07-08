import { useAuth } from '../context/AuthContext';
import { User, Mail, Shield, Info, Calendar, Key } from 'lucide-react';

export default function Settings() {
  const { user } = useAuth();

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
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
              <User className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Settings</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Manage your account settings</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {/* Profile */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-blue-600" />
            </div>
            Profile Information
          </h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="label">Full Name</label>
              <div className="input bg-gray-50 text-gray-900 cursor-default flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                {user?.fullName || 'N/A'}
              </div>
            </div>
            <div>
              <label className="label">Email</label>
              <div className="input bg-gray-50 text-gray-900 cursor-default flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" />
                {user?.email || 'N/A'}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <label className="label flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-gray-400" />
              Account Created
            </label>
            <div className="input bg-gray-50 text-gray-500 cursor-default">With TaxFlow</div>
          </div>
        </div>
      </div>

      {/* Account Info */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 flex items-center justify-center">
              <Shield className="w-3.5 h-3.5 text-purple-600" />
            </div>
            Account Information
          </h3>
        </div>
        <div className="p-6 space-y-3">
          <div className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors">
            <span className="text-sm text-gray-500 flex items-center gap-2">
              <Key className="w-4 h-4" /> User ID
            </span>
            <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2 py-1 rounded">{user?.id}</span>
          </div>
          <div className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors">
            <span className="text-sm text-gray-500">Plan</span>
            <span className="badge-blue">Free Tier</span>
          </div>
          <div className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors">
            <span className="text-sm text-gray-500">Data Storage</span>
            <span className="text-sm text-gray-400">Local SQLite Database</span>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-amber-50 to-amber-100 flex items-center justify-center">
              <Info className="w-3.5 h-3.5 text-amber-600" />
            </div>
            About TaxFlow
          </h3>
        </div>
        <div className="p-6">
          <p className="text-sm text-gray-600 mb-5 leading-relaxed">
            TaxFlow is a US federal tax estimation tool that helps you understand your tax situation,
            plan for tax season, and make informed financial decisions.
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors">
              <span className="text-sm text-gray-500">Version</span>
              <span className="text-xs font-mono text-gray-400">1.0.0</span>
            </div>
            <div className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors">
              <span className="text-sm text-gray-500">Tax Year</span>
              <span className="text-sm font-medium">2025-2026</span>
            </div>
            <div className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-gray-50 transition-colors">
              <span className="text-sm text-gray-500">Data</span>
              <span className="text-sm text-gray-400">All data stored locally</span>
            </div>
          </div>
          <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 leading-relaxed flex items-start gap-3">
            <span>⚠️</span>
            <span>This is a tax estimation tool only. Calculations are approximations based on 2025-2026 US federal tax brackets. Consult a qualified tax professional for official tax advice.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
