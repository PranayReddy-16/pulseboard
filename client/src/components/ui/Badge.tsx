import React from 'react';
import type { TaskPriority, TaskStatus } from '../../types';

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  urgent: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  high: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  medium: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  low: 'bg-slate-700/60 text-slate-300 border-slate-600/50',
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

export const PriorityBadge: React.FC<{ priority: TaskPriority }> = ({ priority }) => (
  <span
    className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium capitalize ${PRIORITY_STYLES[priority]}`}
  >
    {priority}
  </span>
);

export const StatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => (
  <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
    {STATUS_LABELS[status]}
  </span>
);

export const STATUS_COLUMN_CONFIG: Array<{
  id: TaskStatus;
  title: string;
  dotColor: string;
}> = [
  { id: 'backlog', title: 'Backlog', dotColor: 'bg-slate-400' },
  { id: 'todo', title: 'To Do', dotColor: 'bg-sky-400' },
  { id: 'in_progress', title: 'In Progress', dotColor: 'bg-amber-400' },
  { id: 'in_review', title: 'In Review', dotColor: 'bg-purple-400' },
  { id: 'done', title: 'Done', dotColor: 'bg-emerald-400' },
];
