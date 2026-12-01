import { api } from './axios';
import type { Task, TaskComment, TaskPriority, TaskStatus } from '../types';

export const tasksApi = {
  async list(
    workspaceId: string,
    params?: {
      projectId?: string;
      status?: string;
      priority?: string;
      assigneeId?: string;
      q?: string;
      cursor?: string;
      limit?: number;
    }
  ) {
    const res = await api.get(`/workspaces/${workspaceId}/tasks`, { params });
    return res.data.data as {
      items: Task[];
      nextCursor: string | null;
      hasMore: boolean;
    };
  },

  async getById(workspaceId: string, taskId: string) {
    const res = await api.get(`/workspaces/${workspaceId}/tasks/${taskId}`);
    return res.data.data.task as Task;
  },

  async create(
    workspaceId: string,
    payload: {
      projectId: string;
      title: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      assigneeIds?: string[];
      labels?: string[];
      dueDate?: string | null;
    }
  ) {
    const res = await api.post(`/workspaces/${workspaceId}/tasks`, payload);
    return res.data.data.task as Task;
  },

  async update(
    workspaceId: string,
    taskId: string,
    payload: {
      title?: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      assigneeIds?: string[];
      labels?: string[];
      dueDate?: string | null;
      expectedVersion?: number;
    }
  ) {
    const res = await api.patch(`/workspaces/${workspaceId}/tasks/${taskId}`, payload);
    return res.data.data.task as Task;
  },

  async move(
    workspaceId: string,
    taskId: string,
    payload: { status: TaskStatus; position: number; expectedVersion?: number }
  ) {
    const res = await api.patch(`/workspaces/${workspaceId}/tasks/${taskId}/move`, payload);
    return res.data.data.task as Task;
  },

  async uploadAttachment(workspaceId: string, taskId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post(`/workspaces/${workspaceId}/tasks/${taskId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data.task as Task;
  },

  async remove(workspaceId: string, taskId: string) {
    await api.delete(`/workspaces/${workspaceId}/tasks/${taskId}`);
  },

  async listComments(workspaceId: string, taskId: string, cursor?: string) {
    const res = await api.get(`/workspaces/${workspaceId}/tasks/${taskId}/comments`, {
      params: { cursor },
    });
    return res.data.data as {
      items: TaskComment[];
      nextCursor: string | null;
      hasMore: boolean;
    };
  },

  async createComment(workspaceId: string, taskId: string, body: string) {
    const res = await api.post(`/workspaces/${workspaceId}/tasks/${taskId}/comments`, { body });
    return res.data.data.comment as TaskComment;
  },
};
