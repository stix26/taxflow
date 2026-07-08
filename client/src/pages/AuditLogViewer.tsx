import { useState, useRef, useCallback, useEffect } from 'react';
import { Activity, Search, Download, ChevronDown, ChevronUp, Clock, User, Globe, RefreshCcw } from 'lucide-react';

type LogEntry = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  user_id: string;
  user_email?: string;
  details?: string;
  ip_address?: string;
  created_at: string;
};

export default function AuditLogViewer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const loaderRef = useRef<HTMLDivElement>(null);

  const loadLogs = useCallback(async (pageNum: number, append = false) => {
    if (!append) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const { adminApi } = await import('../utils/api');
      const data = await adminApi.auditLog(pageNum, 50);
      const entries: LogEntry[] = (data.events || []).map((e: any) => ({
        id: e.id,
        action: e.action,
        entity_type: e.resource,
        entity_id: e.resource_id,
        user_id: e.user_id,
        user_email: e.email,
        details: e.details,
        ip_address: e.ip_address,
        created_at: e.created_at,
      }));
      if (append && pageNum > 1) {
        setLogs(prev => [...prev, ...entries]);
      } else {
        setLogs(entries);
      }
      setHasMore(data.events.length === 50);
    } catch (err: any) { setError(err.message || 'Failed to load audit logs');
    } finally { setLoading(false); setLoadingMore(false); }
  }, []);

  useEffect(() => { loadLogs(1); }, [loadLogs]);

  // Infinite scroll
  useEffect(() => {
    const el = loaderRef.current;
    if (!el || !hasMore || loading) return;
    const observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !loadingMore) {
        setPage(p => p + 1);
        loadLogs(page + 1, true);
      }
    }, { rootMargin: '200px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, loadLogs]);

  const filtered = logs.filter(log =>
    !searchTerm || log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.user_email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const exportLogs = async () => {
    try {
      const text = filtered.map(l =>
        `[${l.created_at}] ${l.action} on ${l.entity_type} by ${l.user_email || l.user_id}`
      ).join('\n');
      await navigator.clipboard.writeText(text);
    } catch { /* ignore */ }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400 animate-pulse">Loading audit logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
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
              <Activity className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Audit Log</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">Track all system activity and changes</p>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {error && <div className="alert-error animate-fade-in flex items-center gap-2"><span>⚠️</span> {error}</div>}

      {/* Filters */}
      <div className="card overflow-hidden stagger-children">
        <div className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" className="input pl-9" placeholder="Search actions, entity types, emails..."
              value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
          <button onClick={() => loadLogs(1)} className="btn-ghost btn-sm"><RefreshCcw className="w-4 h-4" /></button>
          <button onClick={exportLogs} className="btn-secondary btn-sm"><Download className="w-4 h-4" /> Export</button>
        </div>
      </div>

      {/* Log Entries */}
      <div className="card overflow-hidden stagger-children">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center">
              <Activity className="w-3.5 h-3.5 text-blue-600" />
            </div>
            Activity Log ({filtered.length})
          </h3>
          <span className="text-xs text-gray-400"><Clock className="w-3.5 h-3.5 inline" /> Real-time</span>
        </div>
        <div className="divide-y divide-gray-50">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-4">
                <Activity className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">No log entries found</p>
              <p className="text-xs text-gray-400 mt-1">Try adjusting your search</p>
            </div>
          ) : (
            filtered.map((log) => (
              <div key={log.id}>
                <div
                  className="flex items-center justify-between px-6 py-3.5 hover:bg-blue-50/30 cursor-pointer transition-colors"
                  onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center shrink-0">
                      <Activity className="w-4 h-4 text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{log.action}</p>
                      <p className="text-xs text-gray-500 truncate flex items-center gap-1.5">
                        <User className="w-3 h-3" /> {log.user_email || log.user_id}
                        <span className="text-gray-300 mx-1">·</span>
                        {log.entity_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-gray-400 whitespace-nowrap">{log.created_at}</span>
                    {expandedLog === log.id ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                  </div>
                </div>
                {expandedLog === log.id && (
                  <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-blue-50/30 border-t border-gray-100 animate-fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-gray-500">Action:</span>
                        <span className="ml-2 font-medium">{log.action}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Entity Type:</span>
                        <span className="ml-2 font-medium">{log.entity_type}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Entity ID:</span>
                        <code className="ml-2 text-xs bg-white px-2 py-0.5 rounded">{log.entity_id}</code>
                      </div>
                      <div>
                        <span className="text-gray-500">User ID:</span>
                        <code className="ml-2 text-xs bg-white px-2 py-0.5 rounded">{log.user_id}</code>
                      </div>
                      {log.ip_address && (
                        <div>
                          <span className="text-gray-500 flex items-center gap-1"><Globe className="w-3 h-3" /> IP:</span>
                          <code className="ml-2 text-xs bg-white px-2 py-0.5 rounded">{log.ip_address}</code>
                        </div>
                      )}
                      <div>
                        <span className="text-gray-500 flex items-center gap-1"><Clock className="w-3 h-3" /> Timestamp:</span>
                        <span className="ml-2 text-xs">{log.created_at}</span>
                      </div>
                    </div>
                    {log.details && (
                      <div className="mt-3">
                        <span className="text-sm text-gray-500">Details:</span>
                        <pre className="mt-1 text-xs bg-white p-3 rounded-lg border whitespace-pre-wrap">{log.details}</pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        {/* Infinite scroll trigger */}
        <div ref={loaderRef} className="flex justify-center py-4">
          {loadingMore && <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />}
          {!hasMore && filtered.length > 0 && <span className="text-xs text-gray-400">All logs loaded</span>}
        </div>
      </div>
    </div>
  );
}
