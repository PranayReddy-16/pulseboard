import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, ListTodo, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { analyticsApi } from '../api/analytics.api';
import { projectsApi } from '../api/projects.api';
import { AnalyticsCharts } from '../components/analytics/AnalyticsCharts';
import { PriorityBadge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { useWorkspaceStore } from '../store/workspace.store';

export const DashboardPage: React.FC = () => {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', workspaceId],
    queryFn: () => analyticsApi.getAnalytics(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const { data: projects } = useQuery({
    queryKey: ['projects', workspaceId],
    queryFn: () => projectsApi.list(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  if (!workspaceId || isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const summary = analytics?.summary ?? {
    totalTasks: 0,
    completedTasks: 0,
    overdueCount: 0,
    completionRate: 0,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Workspace Overview</h1>
          <p className="text-sm text-slate-400">
            Real-time task velocity, status distribution, and overdue alerts
          </p>
        </div>
        {projects && projects.length > 0 && (
          <Link
            to={`/board/${projects[0]._id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Open {projects[0].name} Board <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Total Tasks</span>
            <ListTodo className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-100">{summary.totalTasks}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-100">{summary.completedTasks}</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Completion Rate</span>
            <Clock className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-100">{summary.completionRate}%</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium uppercase tracking-wider">Overdue</span>
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-rose-400">{summary.overdueCount}</p>
        </div>
      </div>

      {analytics && <AnalyticsCharts analytics={analytics} />}

      {/* Overdue Tasks */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-sm font-semibold text-slate-200 mb-3">Overdue Tasks</h2>
        {!analytics?.overdueTasks.length ? (
          <p className="text-sm text-slate-500">No overdue tasks. Great job staying on track!</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {analytics.overdueTasks.map((t) => (
              <Link
                key={t._id}
                to={`/board/${t.projectId}?task=${t._id}`}
                className="flex items-center justify-between py-3 hover:bg-slate-800/40 px-2 rounded-lg transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-slate-400">{t.key}</span>
                  <span className="truncate text-sm font-medium text-slate-100">{t.title}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <PriorityBadge priority={t.priority as 'urgent' | 'high' | 'medium' | 'low'} />
                  <span className="text-xs text-rose-400">
                    Due {new Date(t.dueDate).toLocaleDateString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
