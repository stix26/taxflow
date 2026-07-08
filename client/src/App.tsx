import { lazy, Suspense, useState, useEffect } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import AiAssistant from './components/AiAssistant';
import ErrorFallback from './components/ErrorFallback';
import CommandPalette from './components/CommandPalette';
import ProtectedRoute from './components/ProtectedRoute';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Planning = lazy(() => import('./pages/Planning'));
const Settings = lazy(() => import('./pages/Settings'));
const Documents = lazy(() => import('./pages/Documents'));
const Security = lazy(() => import('./pages/Security'));
const TeamManagement = lazy(() => import('./pages/TeamManagement'));
const OrganizationSettings = lazy(() => import('./pages/OrganizationSettings'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AuditLogViewer = lazy(() => import('./pages/AuditLogViewer'));
const Entities = lazy(() => import('./pages/Entities'));

function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarVisible, setSidebarVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    const stored = localStorage.getItem('sidebarVisible');
    return stored !== null ? stored === 'true' : true;
  });
  const [sidebarMini, setSidebarMini] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('sidebarMini');
    return stored !== null ? stored === 'true' : false;
  });
  const [mobileSidebar, setMobileSidebar] = useState(false);

  // Persist sidebar state
  useEffect(() => { localStorage.setItem('sidebarVisible', String(sidebarVisible)); }, [sidebarVisible]);
  useEffect(() => { localStorage.setItem('sidebarMini', String(sidebarMini)); }, [sidebarMini]);

  const toggleSidebar = () => {
    if (sidebarVisible && !sidebarMini) {
      // First click: go to mini (icons only)
      setSidebarMini(true);
    } else if (sidebarVisible && sidebarMini) {
      // Second click: hide completely
      setSidebarVisible(false);
      setSidebarMini(false);
    } else {
      // Third click: restore full
      setSidebarVisible(true);
      setSidebarMini(false);
    }
  };

  // Close mobile sidebar on resize above lg breakpoint
  useEffect(() => {
    function handler() {
      if (window.innerWidth >= 1024) setMobileSidebar(false);
    }
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  // Close mobile sidebar on route change
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  useEffect(() => { setMobileSidebar(false); }, [pathname]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile overlay */}
      {mobileSidebar && (
        <div
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm lg:hidden animate-fade-in"
          onClick={() => setMobileSidebar(false)}
        />
      )}

      {/* Mobile sidebar */}
      <div className={`fixed inset-y-0 left-0 z-40 transition-transform duration-300 ease-in-out lg:hidden ${
        mobileSidebar ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <Sidebar collapsed={false} mini={false} hidden={false} onToggle={() => setMobileSidebar(false)} />
      </div>

      {/* Desktop sidebar */}
      <div className={`hidden lg:block fixed inset-y-0 left-0 z-40 transition-all duration-300 ease-in-out ${
        !sidebarVisible ? '-translate-x-full' : sidebarMini ? 'w-16' : 'w-60'
      }`}>
        <Sidebar collapsed={sidebarMini} mini={sidebarMini} hidden={!sidebarVisible} onToggle={toggleSidebar} />
      </div>

      {/* Main content area */}
      <div className={`min-h-screen transition-all duration-300 ease-in-out ${
        sidebarVisible ? (sidebarMini ? 'lg:ml-16' : 'lg:ml-60') : 'lg:ml-0'
      }`}>
        <TopBar onMenuToggle={() => setMobileSidebar(true)} />
        <main className="p-6">
          {children}
        </main>
      </div>
      <AiAssistant />
      <CommandPalette />
      <Toaster position="top-right" toastOptions={{ duration: 4000, style: { borderRadius: '12px', fontSize: '14px' } }} />
    </div>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner w-8 h-8" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="spinner w-8 h-8" />
        <p className="text-sm text-gray-400">Loading...</p>
      </div>
    </div>
  );
}

function AnimatedPage({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={
          <PublicRoute><AnimatedPage><Login /></AnimatedPage></PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute><AnimatedPage><Register /></AnimatedPage></PublicRoute>
        } />

        {[
          { path: '/dashboard', page: <Dashboard /> },
          { path: '/entities', page: <Entities /> },
          { path: '/planning', page: <Planning /> },
          { path: '/settings', page: <Settings /> },
          { path: '/documents', page: <Documents /> },
          { path: '/security', page: <Security /> },
          { path: '/team', page: <TeamManagement /> },
          { path: '/organization', page: <OrganizationSettings /> },
          { path: '/admin', page: <AdminDashboard /> },
          { path: '/admin/audit-log', page: <AuditLogViewer /> },
          { path: '/admin/users', page: <AdminDashboard /> },
        ].map(r => (
          <Route key={r.path} path={r.path} element={
            <ProtectedRoute>
              <ErrorBoundary FallbackComponent={ErrorFallback} onReset={() => window.location.reload()}>
                <AppLayout>
                  <AnimatePresence mode="wait">
                    <AnimatedPage key={r.path}>{r.page}</AnimatedPage>
                  </AnimatePresence>
                </AppLayout>
              </ErrorBoundary>
            </ProtectedRoute>
          } />
        ))}

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
