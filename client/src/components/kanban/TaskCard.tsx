import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, Paperclip, GripVertical } from 'lucide-react';
import type { Task } from '../../types';
import { PriorityBadge } from '../ui/Badge';

interface TaskCardProps {
  task: Task;
  disabled?: boolean;
  onOpen: (task: Task) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, disabled = false, onOpen }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
    disabled,
    data: { task },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOverdue =
    task.dueDate && task.status !== 'done' && new Date(task.dueDate).getTime() < Date.now();

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group rounded-xl border border-slate-800 bg-slate-900 p-3 shadow-sm transition hover:border-slate-700 ${
        isDragging ? 'opacity-50 ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {!disabled && (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`Drag ${task.key}`}
              className="cursor-grab text-slate-500 hover:text-slate-300 active:cursor-grabbing"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
          <span className="font-mono text-[11px] font-medium text-slate-400">{task.key}</span>
        </div>
        <PriorityBadge priority={task.priority} />
      </div>

      <button
        type="button"
        onClick={() => onOpen(task)}
        className="mt-2 block w-full text-left text-sm font-medium text-slate-100 hover:text-indigo-300 focus:outline-none"
      >
        {task.title}
      </button>

      {task.labels.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {task.labels.slice(0, 3).map((label) => (
            <span
              key={label}
              className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 ${
                isOverdue ? 'text-rose-400 font-medium' : 'text-slate-400'
              }`}
            >
              <Calendar className="h-3 w-3" />
              {new Date(task.dueDate).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}
          {task.attachments.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              {task.attachments.length}
            </span>
          )}
        </div>

        <div className="flex -space-x-1.5">
          {task.assigneeIds.slice(0, 3).map((assignee) => (
            <div
              key={assignee._id}
              title={assignee.name}
              className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-900 text-[10px] font-bold text-white"
              style={{ backgroundColor: assignee.avatarColor }}
            >
              {assignee.name.charAt(0).toUpperCase()}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
