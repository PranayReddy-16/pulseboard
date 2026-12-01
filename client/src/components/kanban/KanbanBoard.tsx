import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '../../api/tasks.api';
import { useUIStore } from '../../store/ui.store';
import type { Task, TaskStatus } from '../../types';
import { STATUS_COLUMN_CONFIG } from '../ui/Badge';
import { KanbanColumn } from './KanbanColumn';
import { TaskCard } from './TaskCard';

interface KanbanBoardProps {
  workspaceId: string;
  projectId: string;
  tasks: Task[];
  canEdit: boolean;
  onAddTask: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  workspaceId,
  projectId,
  tasks,
  canEdit,
  onAddTask,
  onOpenTask,
}) => {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
    };
    for (const task of tasks) {
      grouped[task.status]?.push(task);
    }
    for (const status of Object.keys(grouped) as TaskStatus[]) {
      grouped[status].sort((a, b) => a.position - b.position);
    }
    return grouped;
  }, [tasks]);

  const moveMutation = useMutation({
    mutationFn: (vars: {
      taskId: string;
      status: TaskStatus;
      position: number;
      expectedVersion: number;
    }) =>
      tasksApi.move(workspaceId, vars.taskId, {
        status: vars.status,
        position: vars.position,
        expectedVersion: vars.expectedVersion,
      }),
    onMutate: async (vars) => {
      const queryKey = ['tasks', workspaceId, projectId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<{ items: Task[] }>(queryKey);

      if (previous) {
        queryClient.setQueryData(queryKey, {
          ...previous,
          items: previous.items.map((t) =>
            t._id === vars.taskId
              ? { ...t, status: vars.status, position: vars.position }
              : t
          ),
        });
      }
      return { previous, queryKey };
    },
    onError: (err: unknown, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
      const message =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
          ?.error?.message || 'Could not move card';
      addToast({ title: 'Move reverted', description: message, variant: 'error' });
      queryClient.invalidateQueries({ queryKey: ['tasks', workspaceId, projectId] });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', workspaceId, projectId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', workspaceId] });
    },
  });

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t._id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over || !canEdit) return;

    const dragged = tasks.find((t) => t._id === active.id);
    if (!dragged) return;

    const overId = String(over.id);
    const isColumnDrop = STATUS_COLUMN_CONFIG.some((c) => c.id === overId);

    let targetStatus: TaskStatus = dragged.status;
    let newPosition = dragged.position;

    if (isColumnDrop) {
      targetStatus = overId as TaskStatus;
      const colTasks = tasksByStatus[targetStatus].filter((t) => t._id !== dragged._id);
      const last = colTasks[colTasks.length - 1];
      newPosition = last ? last.position + 1000 : 1000;
    } else {
      const overTask = tasks.find((t) => t._id === overId);
      if (!overTask) return;
      targetStatus = overTask.status;

      const colTasks = tasksByStatus[targetStatus].filter((t) => t._id !== dragged._id);
      const overIndex = colTasks.findIndex((t) => t._id === overTask._id);

      if (overIndex === -1) {
        newPosition = 1000;
      } else {
        const prev = colTasks[overIndex - 1];
        const next = colTasks[overIndex];
        if (!prev) {
          newPosition = next.position - 500;
        } else {
          newPosition = (prev.position + next.position) / 2;
        }
      }
    }

    if (targetStatus === dragged.status && newPosition === dragged.position) {
      return;
    }

    moveMutation.mutate({
      taskId: dragged._id,
      status: targetStatus,
      position: newPosition,
      expectedVersion: dragged.version,
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {STATUS_COLUMN_CONFIG.map((col) => (
          <KanbanColumn
            key={col.id}
            id={col.id}
            title={col.title}
            dotColor={col.dotColor}
            tasks={tasksByStatus[col.id]}
            canEdit={canEdit}
            onAddTask={onAddTask}
            onOpenTask={onOpenTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-64 rotate-2 opacity-95">
            <TaskCard task={activeTask} onOpen={() => undefined} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
