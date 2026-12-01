import React, { useEffect, useState } from 'react';
import { Search, FolderKanban, CheckSquare2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { analyticsApi } from '../../api/analytics.api';
import { useDebounce } from '../../hooks/useDebounce';
import { useUIStore } from '../../store/ui.store';
import { useWorkspaceStore } from '../../store/workspace.store';
import { PriorityBadge, StatusBadge } from '../ui/Badge';

export const CommandSearchModal: React.FC = () => {
  const open = useUIStore((s) => s.isCommandOpen);
  const setOpen = useUIStore((s) => s.setCommandOpen);
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const debouncedQuery = useDebounce(query, 200);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useUIStore.getState().isCommandOpen);
      } else if (e.key === 'Escape' && useUIStore.getState().isCommandOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  const { data, isLoading } = useQuery({
    queryKey: ['search', workspaceId, debouncedQuery, statusFilter, priorityFilter],
    queryFn: () =>
      analyticsApi.search(workspaceId!, {
        q: debouncedQuery || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
      }),
    enabled: open && Boolean(workspaceId),
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 pt-20 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, keys (e.g. CORE-3), labels, or projects..."
            aria-label="Search tasks and projects"
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-800 bg-slate-900/60 px-4 py-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
          >
            <option value="">All statuses</option>
            <option value="backlog">Backlog</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="in_review">In Review</option>
            <option value="done">Done</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
          >
            <option value="">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-400">Searching...</p>
          ) : (
            <>
              {data?.projects && data.projects.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Projects
                  </p>
                  <div className="space-y-1">
                    {data.projects.map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => {
                          navigate(`/board/${p._id}`);
                          setOpen(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-800"
                      >
                        <FolderKanban className="h-4 w-4 text-indigo-400" />
                        <span className="text-xs font-mono text-slate-400">{p.key}</span>
                        <span className="text-sm font-medium text-slate-100">{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tasks ({data?.tasks.length ?? 0})
                </p>
                {!data?.tasks.length ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No matching tasks found.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {data.tasks.map((task) => (
                      <button
                        key={task._id}
                        type="button"
                        onClick={() => {
                          navigate(`/board/${task.projectId}?task=${task._id}`);
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CheckSquare2 className="h-4 w-4 shrink-0 text-slate-400" />
                          <span className="text-xs font-mono text-slate-400 shrink-0">
                            {task.key}
                          </span>
                          <span className="truncate text-sm text-slate-100">{task.title}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <PriorityBadge priority={task.priority} />
                          <StatusBadge status={task.status} />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
