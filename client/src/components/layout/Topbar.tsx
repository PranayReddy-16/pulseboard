import React from 'react';
import { Menu, Search, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../api/auth.api';
import { useAuthStore } from '../../store/auth.store';
import { useUIStore } from '../../store/ui.store';
import { useWorkspaceStore } from '../../store/workspace.store';
import { NotificationBell } from '../notifications/NotificationBell';

export const Topbar: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const onlineUsers = useWorkspaceStore((s) => s.onlineUsers);
  const setCommandOpen = useUIStore((s) => s.setCommandOpen);
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await authApi.logout().catch(() => undefined);
    clearSession();
    navigate('/login');
  };

  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900/60 px-4 backdrop-blur">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation"
          className="lg:hidden rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-1.5 text-sm text-slate-400 hover:border-slate-600 hover:text-slate-200 w-48 sm:w-72"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="flex-1 text-left truncate">Search tasks & projects...</span>
          <kbd className="hidden sm:inline rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px]">
            Ctrl K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-3">
        {/* Live Presence Avatars */}
        {onlineUsers.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5" title="Online in workspace">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-slate-400">{onlineUsers.length} online</span>
          </div>
        )}

        <NotificationBell />

        <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: user?.avatarColor || '#6366f1' }}
          >
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <span className="hidden md:block text-sm font-medium text-slate-200 max-w-32 truncate">
            {user?.name}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
