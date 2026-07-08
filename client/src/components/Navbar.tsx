import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect } from 'react';
import { orgApi, type Organization } from '../utils/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [orgDropdown, setOrgDropdown] = useState(false);

  useEffect(() => {
    if (user) {
      orgApi.list().then(res => setOrgs(res.organizations)).catch(() => {});
    }
  }, [user]);

  const isActive = (path: string) => location.pathname === path;

  const navLinks = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/calculator', label: 'Calculator', icon: '🧮' },
    { path: '/documents', label: 'Documents', icon: '📄' },
    { path: '/planning', label: 'Tax Planning', icon: '📈' },
    { path: '/team', label: 'Team', icon: '👥' },
    { path: '/organization', label: 'Org', icon: '🏢' },
    { path: '/security', label: 'Security', icon: '🔐' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
    { path: '/admin', label: 'Admin', icon: '🛡️' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/dashboard" className="flex items-center space-x-2">
              <span className="text-2xl">💰</span>
              <span className="text-xl font-bold text-gray-900">TaxFlow</span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  isActive(link.path)
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <span className="mr-1.5">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>

          {/* User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Org Switcher */}
            <div className="relative">
              <button
                onClick={() => setOrgDropdown(!orgDropdown)}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg px-3 py-1.5 border border-gray-200"
              >
                <span className="text-xs">🏢</span>
                <span className="max-w-[120px] truncate">{orgs[0]?.name || 'Org'}</span>
                <svg className={`w-3 h-3 transition-transform ${orgDropdown ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {orgDropdown && (
                <div className="absolute right-0 mt-1 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  {orgs.map(org => (
                    <button
                      key={org.id}
                      onClick={() => { setOrgDropdown(false); }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <span className="text-xs">🏢</span>
                      <span className="truncate">{org.name}</span>
                      <span className="ml-auto text-xs text-gray-400 capitalize">{org.role}</span>
                    </button>
                  ))}
                  <hr className="my-1" />
                  <Link
                    to="/organization"
                    onClick={() => setOrgDropdown(false)}
                    className="block px-4 py-2 text-sm text-primary-600 hover:bg-gray-50"
                  >
                    Manage Organizations
                  </Link>
                </div>
              )}
            </div>

            <div className="text-sm text-gray-500">
              <span className="font-medium text-gray-700">{user.fullName}</span>
            </div>
            <button
              onClick={handleLogout}
              className="btn-secondary text-sm py-2 px-4"
            >
              Sign Out
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-100"
            >
              {mobileOpen ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-3 rounded-lg text-sm font-medium ${
                  isActive(link.path)
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <span className="mr-2">{link.icon}</span>
                {link.label}
              </Link>
            ))}
            <hr className="my-2" />
            <div className="px-4 py-2 text-sm text-gray-500">{user.email}</div>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
