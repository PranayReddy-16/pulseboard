import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { Task, TaskStatus } from '../../types';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  dotColor: string;
  tasks: Task[];
  canEdit: boolean;
  onAddTask: (status: TaskStatus) => void;
  onOpenTask: (task: Task) => void;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  id,
  title,
  dotColor,
  tasks,
  canEdit,
  onAddTask,
  onOpenTask,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section
      aria-label={`${title} column`}
      className={`flex flex-col rounded-xl border bg-slate-900/50 transition ${
        isOver ? 'border-indigo-500/60 bg-indigo-500/5' : 'border-slate-800/90'
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            {title}
          </h3>
          <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
            {tasks.length}
          </span>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => onAddTask(id)}
            aria-label={`Add task to ${title}`}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      <div ref={setNodeRef} className="flex-1 space-y-2.5 p-2.5 min-h-[180px]">
        <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} disabled={!canEdit} onOpen={onOpenTask} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-500">
            Drop card here
          </div>
        )}
      </div>
    </section>
  );
};
