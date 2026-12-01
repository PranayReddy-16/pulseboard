import { api } from './axios';
import type { User } from '../types';

export const authApi = {
  async register(payload: { name: string; email: string; password: string }) {
    const res = await api.post('/auth/register', payload);
    return res.data.data as {
      user: User;
      accessToken: string;
      defaultWorkspaceId: string;
      verificationToken?: string;
    };
  },

  async login(payload: { email: string; password: string }) {
    const res = await api.post('/auth/login', payload);
    return res.data.data as { user: User; accessToken: string };
  },

  async refresh() {
    const res = await api.post('/auth/refresh');
    return res.data.data as { user: User; accessToken: string };
  },

  async logout() {
    await api.post('/auth/logout');
  },

  async verifyEmail(token: string) {
    const res = await api.post('/auth/verify-email', { token });
    return res.data.data as { user: User };
  },

  async forgotPassword(email: string) {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data.data as { sent: boolean; resetToken?: string };
  },

  async resetPassword(token: string, password: string) {
    const res = await api.post('/auth/reset-password', { token, password });
    return res.data.data as { reset: boolean };
  },
};
