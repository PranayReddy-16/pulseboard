import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/auth.store';
import { useUIStore } from '../store/ui.store';
import { useWorkspaceStore } from '../store/workspace.store';
import type { NotificationItem, Task, TaskComment } from '../types';

export function useSocket() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const setOnlineUsers = useWorkspaceStore((s) => s.setOnlineUsers);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!accessToken) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    const socket = io(socketUrl, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('presence:update', (payload: { workspaceId: string; onlineUsers: Array<{ id: string; name: string }> }) => {
      if (payload.workspaceId === useWorkspaceStore.getState().activeWorkspaceId) {
        setOnlineUsers(payload.onlineUsers);
      }
    });

    socket.on('task:created', (task: Task) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', task.workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', task.workspaceId] });
    });

    socket.on('task:updated', (task: Task) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', task.workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['task', task.workspaceId, task._id] });
      queryClient.invalidateQueries({ queryKey: ['analytics', task.workspaceId] });
    });

    socket.on('task:moved', (payload: { task: Task; actorId: string }) => {
      const wsId = payload.task.workspaceId;
      queryClient.invalidateQueries({ queryKey: ['tasks', wsId] });
      queryClient.invalidateQueries({ queryKey: ['analytics', wsId] });
    });

    socket.on('task:deleted', () => {
      const wsId = useWorkspaceStore.getState().activeWorkspaceId;
      if (wsId) {
        queryClient.invalidateQueries({ queryKey: ['tasks', wsId] });
        queryClient.invalidateQueries({ queryKey: ['analytics', wsId] });
      }
    });

    socket.on('comment:created', (payload: { taskId: string; comment: TaskComment }) => {
      queryClient.invalidateQueries({ queryKey: ['comments', payload.taskId] });
    });

    socket.on('notification:new', (notification: NotificationItem) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      addToast({
        title: notification.title,
        description: notification.message,
        variant: 'info',
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, queryClient, setOnlineUsers, addToast]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !activeWorkspaceId) return;

    socket.emit('workspace:join', activeWorkspaceId);
    return () => {
      socket.emit('workspace:leave', activeWorkspaceId);
    };
  }, [activeWorkspaceId, accessToken]);
}
