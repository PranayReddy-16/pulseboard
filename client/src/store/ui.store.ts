import { create } from 'zustand';

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: 'info' | 'success' | 'error';
}

interface UIState {
  isCommandOpen: boolean;
  isSidebarOpen: boolean;
  toasts: Toast[];
  setCommandOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isCommandOpen: false,
  isSidebarOpen: false,
  toasts: [],
  setCommandOpen: (isCommandOpen) => set({ isCommandOpen }),
  setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4500);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
