import { api } from './axios';
import type { Project } from '../types';

export const projectsApi = {
  async list(workspaceId: string) {
    const res = await api.get(`/workspaces/${workspaceId}/projects`);
    return res.data.data.projects as Project[];
  },

  async create(
    workspaceId: string,
    payload: { name: string; key: string; description?: string; color?: string }
  ) {
    const res = await api.post(`/workspaces/${workspaceId}/projects`, payload);
    return res.data.data.project as Project;
  },

  async remove(workspaceId: string, projectId: string) {
    await api.delete(`/workspaces/${workspaceId}/projects/${projectId}`);
  },
};
