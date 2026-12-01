import { create } from 'zustand';
import type { WorkspaceRole } from '../types';

interface OnlineUser {
  id: string;
  name: string;
}

interface WorkspaceState {
  activeWorkspaceId: string | null;
  activeRole: WorkspaceRole | null;
  onlineUsers: OnlineUser[];
  setActiveWorkspace: (id: string | null, role?: WorkspaceRole | null) => void;
  setOnlineUsers: (users: OnlineUser[]) => void;
}

const STORAGE_KEY = 'pulseboard_active_workspace';

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeWorkspaceId:
    typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null,
  activeRole: null,
  onlineUsers: [],
  setActiveWorkspace: (id, role = null) => {
    if (typeof window !== 'undefined') {
      if (id) window.localStorage.setItem(STORAGE_KEY, id);
      else window.localStorage.removeItem(STORAGE_KEY);
    }
    set({ activeWorkspaceId: id, activeRole: role });
  },
  setOnlineUsers: (onlineUsers) => set({ onlineUsers }),
}));
