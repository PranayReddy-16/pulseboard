import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Outlet } from 'react-router-dom';
import { workspacesApi } from '../../api/workspaces.api';
import { useSocket } from '../../hooks/useSocket';
import { useWorkspaceStore } from '../../store/workspace.store';
import { CommandSearchModal } from './CommandSearchModal';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export const AppLayout: React.FC = () => {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);

  useSocket();

  const { data: workspaces } = useQuery({
    queryKey: ['workspaces'],
    queryFn: workspacesApi.list,
  });

  useEffect(() => {
    if (!workspaces || workspaces.length === 0) return;
    const match = workspaces.find((m) => m.workspace._id === activeWorkspaceId);
    if (match) {
      setActiveWorkspace(match.workspace._id, match.role);
    } else {
      setActiveWorkspace(workspaces[0].workspace._id, workspaces[0].role);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspace]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
      <CommandSearchModal />
    </div>
  );
};
