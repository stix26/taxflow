import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, FileText, TrendingUp,
  Users, Building2, Shield, Settings, ShieldCheck,
  Building, ChevronLeft, Sparkles,
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/entities', label: 'Entities', icon: Building2 },
  { path: '/documents', label: 'Documents', icon: FileText },
  { path: '/planning', label: 'Tax Planning', icon: TrendingUp },
  { path: '/team', label: 'Team', icon: Users },
  { path: '/organization', label: 'Organization', icon: Building },
  { path: '/security', label: 'Security', icon: Shield },
  { path: '/settings', label: 'Settings', icon: Settings },
  { path: '/admin', label: 'Admin', icon: ShieldCheck },
];

export default function Sidebar({ mini, onToggle }: { mini: boolean; onToggle: () => void; collapsed?: boolean; hidden?: boolean }) {
  const location = useLocation();
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  return (
    <aside
      className={`flex flex-col bg-white border-r border-gray-200 h-full ${
        mini ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className={`flex h-16 items-center border-b border-gray-100 bg-gradient-to-r from-white to-gray-50/50 ${mini ? 'justify-center px-0' : 'justify-between px-4'}`}>
        {!mini ? (
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-600 to-primary-400 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/20 group-hover:shadow-xl transition-shadow">
              <span className="text-white text-sm font-bold">TF</span>
            </div>
            <div>
              <span className="font-semibold text-gray-900">TaxFlow</span>
              <p className="text-[10px] text-gray-400 -mt-0.5">Tax Platform</p>
            </div>
          </Link>
        ) : (
          <Link to="/dashboard" className="group">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-600 to-primary-400 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/20">
              <span className="text-white text-sm font-bold">TF</span>
            </div>
          </Link>
        )}
        <button
          onClick={onToggle}
          className={`p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors hidden lg:block ${mini ? 'absolute -right-3 top-4 bg-white border border-gray-200 shadow-sm z-50' : ''}`}
          title={mini ? 'Expand' : 'Minimize'}
        >
          <ChevronLeft className={`w-4 h-4 transition-transform duration-200 ${mini ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1 overflow-x-hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path ||
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.path}
              to={item.path}
              onMouseEnter={() => setHoveredItem(item.path)}
              onMouseLeave={() => setHoveredItem(null)}
              className={`relative flex items-center rounded-lg text-sm font-medium transition-all duration-200 ${
                mini ? 'justify-center mx-auto w-10 h-10' : 'gap-3 px-3 py-2.5'
              } ${
                active
                  ? 'bg-gradient-to-r from-primary-50 to-primary-50/50 text-primary-700 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
              title={undefined}
            >
              {active && !mini && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary-600 rounded-r-full" />
              )}
              <Icon className={`w-5 h-5 flex-shrink-0 transition-colors ${
                active ? 'text-primary-600' : 'text-gray-400'
              }`} />
              {!mini && (
                <span className="truncate">{item.label}</span>
              )}
              {active && !mini && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse flex-shrink-0" />
              )}
              {/* Mini tooltip */}
              {mini && hoveredItem === item.path && (
                <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-gray-900 text-white text-xs font-medium rounded-lg shadow-lg whitespace-nowrap z-50 pointer-events-none">
                  {item.label}
                  <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      {!mini && (
        <div className="px-4 py-4 border-t border-gray-100 bg-gradient-to-r from-gray-50/50 to-white">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Sparkles className="w-3 h-3" />
            <span>TaxFlow v1.0</span>
          </div>
        </div>
      )}
      {mini && (
        <div className="py-3 flex justify-center border-t border-gray-100">
          <Sparkles className="w-4 h-4 text-gray-300" />
        </div>
      )}
    </aside>
  );
}
