import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Paperclip, Send, Trash2 } from 'lucide-react';
import { tasksApi } from '../../api/tasks.api';
import { useUIStore } from '../../store/ui.store';
import type { Task, TaskPriority, TaskStatus, WorkspaceMemberItem } from '../../types';
import { Modal } from '../ui/Modal';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  workspaceId: string;
  canEdit: boolean;
  members: WorkspaceMemberItem[];
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  onClose,
  workspaceId,
  canEdit,
  members,
}) => {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'medium');
  const [commentBody, setCommentBody] = useState('');

  React.useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
    }
  }, [task]);

  const { data: commentsData } = useQuery({
    queryKey: ['comments', task?._id],
    queryFn: () => tasksApi.listComments(workspaceId, task!._id),
    enabled: Boolean(task),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Parameters<typeof tasksApi.update>[2]) =>
      tasksApi.update(workspaceId, task!._id, {
        ...payload,
        expectedVersion: task!.version,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', workspaceId] });
      addToast({ title: 'Task saved', variant: 'success' });
      onClose();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
          ?.error?.message || 'Failed to update task';
      addToast({ title: 'Update error', description: msg, variant: 'error' });
      queryClient.invalidateQueries({ queryKey: ['tasks', workspaceId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.remove(workspaceId, task!._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', workspaceId] });
      addToast({ title: 'Task deleted', variant: 'info' });
      onClose();
    },
  });

  const commentMutation = useMutation({
    mutationFn: () => tasksApi.createComment(workspaceId, task!._id, commentBody),
    onSuccess: () => {
      setCommentBody('');
      queryClient.invalidateQueries({ queryKey: ['comments', task?._id] });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => tasksApi.uploadAttachment(workspaceId, task!._id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', workspaceId] });
      addToast({ title: 'Attachment uploaded', variant: 'success' });
    },
    onError: () => {
      addToast({ title: 'Attachment upload failed', variant: 'error' });
    },
  });

  if (!task) return null;

  const toggleAssignee = (userId: string) => {
    if (!canEdit) return;
    const current = task.assigneeIds.map((u) => u._id);
    const next = current.includes(userId)
      ? current.filter((id) => id !== userId)
      : [...current, userId];
    updateMutation.mutate({ assigneeIds: next });
  };

  return (
    <Modal open={Boolean(task)} onClose={onClose} title={`${task.key} — Task Details`} maxWidth="max-w-2xl">
      <div className="space-y-5">
        <div className="space-y-3">
          <input
            disabled={!canEdit}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Task title"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-base font-semibold text-slate-100 disabled:opacity-70"
          />

          <textarea
            disabled={!canEdit}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-label="Task description"
            placeholder="Add detailed notes..."
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-200 disabled:opacity-70"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Status</label>
              <select
                disabled={!canEdit}
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
              >
                <option value="backlog">Backlog</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Priority</label>
              <select
                disabled={!canEdit}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-400 mb-1.5">Assignees</p>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => {
                const active = task.assigneeIds.some((a) => a._id === m.userId._id);
                return (
                  <button
                    key={m._id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleAssignee(m.userId._id)}
                    className={`rounded-full border px-2.5 py-1 text-xs transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.userId.name}
                  </button>
                );
              })}
            </div>
          </div>

          {canEdit && (
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => deleteMutation.mutate()}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Task
              </button>
              <button
                type="button"
                onClick={() => updateMutation.mutate({ title, description, status, priority })}
                disabled={updateMutation.isPending}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>

        {/* Attachments */}
        <div className="border-t border-slate-800 pt-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Attachments ({task.attachments.length})
            </h4>
            {canEdit && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700">
                <Paperclip className="h-3.5 w-3.5" />
                Attach file
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadMutation.mutate(file);
                  }}
                />
              </label>
            )}
          </div>
          {task.attachments.length > 0 && (
            <ul className="space-y-1.5">
              {task.attachments.map((att) => (
                <li key={att._id}>
                  <a
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs text-indigo-400 hover:underline"
                  >
                    <Paperclip className="h-3 w-3" />
                    {att.originalName} ({Math.round(att.size / 1024)} KB)
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Comments */}
        <div className="border-t border-slate-800 pt-4 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Comments
          </h4>

          {canEdit && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (commentBody.trim()) commentMutation.mutate();
              }}
              className="flex gap-2"
            >
              <input
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
              />
              <button
                type="submit"
                disabled={commentMutation.isPending || !commentBody.trim()}
                aria-label="Send comment"
                className="rounded-lg bg-indigo-600 px-3 py-2 text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}

          <div className="space-y-2.5 max-h-56 overflow-y-auto">
            {(commentsData?.items ?? []).map((comment) => (
              <div
                key={comment._id}
                className="rounded-lg border border-slate-800 bg-slate-950/60 p-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{comment.authorId.name}</span>
                  <span className="text-slate-500">
                    {new Date(comment.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-300 whitespace-pre-wrap">{comment.body}</p>
              </div>
            ))}
            {commentsData?.items.length === 0 && (
              <p className="text-xs text-slate-500">No comments yet.</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
