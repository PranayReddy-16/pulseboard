import { api } from './axios';
import type { NotificationItem } from '../types';

export const notificationsApi = {
  async list(cursor?: string) {
    const res = await api.get('/notifications', { params: cursor ? { cursor } : undefined });
    return res.data.data as {
      items: NotificationItem[];
      nextCursor: string | null;
      hasMore: boolean;
      unreadCount: number;
    };
  },

  async markRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
  },

  async markAllRead() {
    await api.patch('/notifications/read-all');
  },
};
