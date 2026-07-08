import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  LayoutDashboard, Building2, FileText, TrendingUp, Users, Building,
  Shield, Settings, ShieldCheck, Search, Sparkles, Command as CmdIcon,
} from 'lucide-react';

const PAGES = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, keywords: 'home main overview' },
  { path: '/entities', label: 'Entities', icon: Building2, keywords: 'business corp llc partnership s-corp' },
  { path: '/documents', label: 'Documents', icon: FileText, keywords: 'files upload pdf' },
  { path: '/planning', label: 'Tax Planning', icon: TrendingUp, keywords: 'tax calculator projection' },
  { path: '/team', label: 'Team', icon: Users, keywords: 'members invite collaborators' },
  { path: '/organization', label: 'Organization', icon: Building, keywords: 'org company settings' },
  { path: '/security', label: 'Security', icon: Shield, keywords: '2fa password auth' },
  { path: '/settings', label: 'Settings', icon: Settings, keywords: 'preferences profile' },
  { path: '/admin', label: 'Admin', icon: ShieldCheck, keywords: 'admin dashboard stats' },
];

const ACTIONS = [
  { id: 'ai-help', label: 'Ask AI Assistant', icon: Sparkles, keywords: 'ai help question assistant', action: () => {
    const btn = document.querySelector<HTMLButtonElement>('[data-ai-toggle]');
    btn?.click();
  }},
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const runAction = useCallback((value: string) => {
    setOpen(false);
    if (value.startsWith('page:')) {
      navigate(value.replace('page:', ''));
    } else if (value.startsWith('action:')) {
      const id = value.replace('action:', '');
      const action = ACTIONS.find(a => a.id === id);
      action?.action();
    }
  }, [navigate]);

  return (
    <>
      {/* Invisible overlay */}
      {open && <div className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-sm" onClick={() => setOpen(false)} />}

      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Command palette"
        className="fixed top-[20%] left-1/2 -translate-x-1/2 z-[101] w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <Search className="w-5 h-5 text-gray-400" />
          <Command.Input
            placeholder="Search pages, actions..."
            className="flex-1 bg-transparent border-none outline-none text-sm text-gray-900 placeholder:text-gray-400"
            autoFocus
          />
          <div className="flex items-center gap-1 text-[10px] text-gray-400 bg-gray-100 rounded-md px-2 py-1">
            <CmdIcon className="w-3 h-3" />K
          </div>
        </div>

        <Command.List className="max-h-72 overflow-y-auto p-2">
          <Command.Empty className="py-8 text-center text-sm text-gray-400">
            No results found.
          </Command.Empty>

          <Command.Group heading="Pages" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 pt-3 pb-1">
            {PAGES.map(page => (
              <Command.Item
                key={page.path}
                value={`page:${page.path}`}
                onSelect={runAction}
                keywords={page.keywords.split(' ')}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 cursor-pointer transition-colors aria-selected:bg-primary-50 aria-selected:text-primary-700"
              >
                <page.icon className="w-4 h-4 text-gray-400" />
                {page.label}
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group heading="Actions" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-2 pt-3 pb-1">
            {ACTIONS.map(action => (
              <Command.Item
                key={action.id}
                value={`action:${action.id}`}
                onSelect={runAction}
                keywords={action.keywords.split(' ')}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 cursor-pointer transition-colors aria-selected:bg-primary-50 aria-selected:text-primary-700"
              >
                <action.icon className="w-4 h-4 text-gray-400" />
                {action.label}
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </>
  );
}
