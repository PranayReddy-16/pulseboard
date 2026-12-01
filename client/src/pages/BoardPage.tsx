import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Filter } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { projectsApi } from '../api/projects.api';
import { tasksApi } from '../api/tasks.api';
import { workspacesApi } from '../api/workspaces.api';
import { CreateTaskModal } from '../components/kanban/CreateTaskModal';
import { KanbanBoard } from '../components/kanban/KanbanBoard';
import { TaskDetailModal } from '../components/kanban/TaskDetailModal';
import { BoardSkeleton } from '../components/ui/Skeleton';
import { useWorkspaceStore } from '../store/workspace.store';
import type { Task, TaskStatus } from '../types';

export const BoardPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeRole = useWorkspaceStore((s) => s.activeRole);

  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState<TaskStatus>('todo');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const { data: projects } = useQuery({
    queryKey: ['projects', workspaceId],
    queryFn: () => projectsApi.list(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const { data: wsDetails } = useQuery({
    queryKey: ['workspace-details', workspaceId],
    queryFn: () => workspacesApi.getDetails(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const { data: tasksData, isLoading } = useQuery({
    queryKey: ['tasks', workspaceId, projectId],
    queryFn: () => tasksApi.list(workspaceId!, { projectId, limit: 200 }),
    enabled: Boolean(workspaceId && projectId),
  });

  const currentProject = projects?.find((p) => p._id === projectId);
  const canEdit = Boolean(activeRole && activeRole !== 'viewer');

  const filteredTasks = useMemo(() => {
    const items = tasksData?.items ?? [];
    return items.filter((t) => {
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (assigneeFilter && !t.assigneeIds.some((a) => a._id === assigneeFilter)) return false;
      return true;
    });
  }, [tasksData, priorityFilter, assigneeFilter]);

  const queryTaskId = searchParams.get('task');
  React.useEffect(() => {
    if (queryTaskId && tasksData?.items) {
      const found = tasksData.items.find((t) => t._id === queryTaskId);
      if (found) setSelectedTask(found);
    }
  }, [queryTaskId, tasksData]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            {currentProject && (
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: currentProject.color }}
              />
            )}
            <h1 className="text-2xl font-bold text-slate-100">
              {currentProject ? `${currentProject.name} (${currentProject.key})` : 'Kanban Board'}
            </h1>
          </div>
          {currentProject?.description && (
            <p className="text-sm text-slate-400 mt-0.5">{currentProject.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Filter className="h-3.5 w-3.5" />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter tasks by priority"
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            aria-label="Filter tasks by assignee"
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="">All Assignees</option>
            {(wsDetails?.members ?? []).map((m) => (
              <option key={m._id} value={m.userId._id}>
                {m.userId.name}
              </option>
            ))}
          </select>

          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setCreateStatus('todo');
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" /> New Task
            </button>
          )}
        </div>
      </div>

      {isLoading || !workspaceId || !projectId ? (
        <BoardSkeleton />
      ) : (
        <KanbanBoard
          workspaceId={workspaceId}
          projectId={projectId}
          tasks={filteredTasks}
          canEdit={canEdit}
          onAddTask={(status) => {
            setCreateStatus(status);
            setCreateOpen(true);
          }}
          onOpenTask={(task) => setSelectedTask(task)}
        />
      )}

      {workspaceId && projectId && (
        <CreateTaskModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          workspaceId={workspaceId}
          projectId={projectId}
          initialStatus={createStatus}
          members={wsDetails?.members ?? []}
        />
      )}

      {workspaceId && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => {
            setSelectedTask(null);
            if (searchParams.has('task')) {
              searchParams.delete('task');
              setSearchParams(searchParams);
            }
          }}
          workspaceId={workspaceId}
          canEdit={canEdit}
          members={wsDetails?.members ?? []}
        />
      )}
    </div>
  );
};
