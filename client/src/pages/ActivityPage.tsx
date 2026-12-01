import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { analyticsApi } from '../api/analytics.api';
import { Skeleton } from '../components/ui/Skeleton';
import { useWorkspaceStore } from '../store/workspace.store';

export const ActivityPage: React.FC = () => {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['activity', workspaceId],
    queryFn: ({ pageParam }) => analyticsApi.getActivity(workspaceId!, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(workspaceId),
  });

  const items = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Audit Trail & Activity Log</h1>
        <p className="text-sm text-slate-400">
          Cursor-paginated history of workspace, project, task, and member actions
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 divide-y divide-slate-800">
        {isLoading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          items.map((item) => (
            <div key={item._id} className="flex items-start justify-between gap-4 p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-slate-800 p-2 text-indigo-400">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm text-slate-200">
                    <span className="font-semibold">{item.actorId?.name || 'System'}</span>{' '}
                    <span className="text-slate-400">performed</span>{' '}
                    <code className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-indigo-300">
                      {item.action}
                    </code>
                  </p>
                  {Object.keys(item.metadata || {}).length > 0 && (
                    <p className="mt-1 text-xs font-mono text-slate-500">
                      {JSON.stringify(item.metadata)}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-xs text-slate-500 shrink-0">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </div>

      {hasNextPage && (
        <div className="text-center">
          <button
            type="button"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-200 hover:bg-slate-700"
          >
            {isFetchingNextPage ? 'Loading...' : 'Load Older Activity'}
          </button>
        </div>
      )}
    </div>
  );
};
