import { api } from './axios';

export const billingApi = {
  async getStatus(workspaceId: string) {
    const res = await api.get(`/workspaces/${workspaceId}/billing`);
    return res.data.data.billing as {
      plan: 'free' | 'pro';
      subscriptionStatus: string;
      stripeConfigured: boolean;
      limits: { maxProjects: number | null; maxMembers: number | null };
    };
  },

  async checkout(workspaceId: string) {
    const res = await api.post(`/workspaces/${workspaceId}/billing/checkout`, { plan: 'pro' });
    return res.data.data as { mode: 'stripe' | 'demo'; url: string };
  },

  async downgrade(workspaceId: string) {
    const res = await api.post(`/workspaces/${workspaceId}/billing/downgrade`);
    return res.data.data;
  },
};
