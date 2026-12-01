import { api } from './axios';
import type { Workspace, WorkspaceMemberItem, WorkspaceMembership, WorkspaceRole } from '../types';

export const workspacesApi = {
  async list() {
    const res = await api.get('/workspaces');
    return res.data.data.workspaces as WorkspaceMembership[];
  },

  async create(name: string) {
    const res = await api.post('/workspaces', { name });
    return res.data.data as { workspace: Workspace; role: WorkspaceRole };
  },

  async getDetails(workspaceId: string) {
    const res = await api.get(`/workspaces/${workspaceId}`);
    return res.data.data as {
      workspace: Workspace;
      currentRole: WorkspaceRole;
      members: WorkspaceMemberItem[];
      pendingInvites: Array<{ email: string; role: string; expiresAt: string }>;
    };
  },

  async invite(workspaceId: string, email: string, role: 'admin' | 'member' | 'viewer') {
    const res = await api.post(`/workspaces/${workspaceId}/invites`, { email, role });
    return res.data.data.invite as {
      inviteId: string;
      email: string;
      role: string;
      inviteToken?: string;
    };
  },

  async acceptInvite(token: string) {
    const res = await api.post('/workspaces/invites/accept', { token });
    return res.data.data as { workspaceId: string; role: WorkspaceRole };
  },

  async updateMemberRole(
    workspaceId: string,
    memberId: string,
    role: 'admin' | 'member' | 'viewer'
  ) {
    const res = await api.patch(`/workspaces/${workspaceId}/members/${memberId}`, { role });
    return res.data.data.member;
  },

  async removeMember(workspaceId: string, memberId: string) {
    await api.delete(`/workspaces/${workspaceId}/members/${memberId}`);
  },
};
