import { api } from './axios';
import type { ActivityItem, Project, Task, WorkspaceAnalytics } from '../types';

export const analyticsApi = {
  async getAnalytics(workspaceId: string, projectId?: string) {
    const res = await api.get(`/workspaces/${workspaceId}/analytics`, {
      params: projectId ? { projectId } : undefined,
    });
    return res.data.data.analytics as WorkspaceAnalytics;
  },

  async getActivity(workspaceId: string, cursor?: string) {
    const res = await api.get(`/workspaces/${workspaceId}/activity`, {
      params: cursor ? { cursor } : undefined,
    });
    return res.data.data as {
      items: ActivityItem[];
      nextCursor: string | null;
      hasMore: boolean;
    };
  },

  async search(
    workspaceId: string,
    params: { q?: string; status?: string; priority?: string }
  ) {
    const res = await api.get(`/workspaces/${workspaceId}/search`, { params });
    return res.data.data as { tasks: Task[]; projects: Project[] };
  },
};
