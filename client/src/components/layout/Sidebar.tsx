import React, { useState } from 'react';
import {
  LayoutDashboard,
  Activity,
  Users,
  CreditCard,
  Plus,
  Layers,
  X,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NavLink, useNavigate } from 'react-router-dom';
import { projectsApi } from '../../api/projects.api';
import { workspacesApi } from '../../api/workspaces.api';
import { useUIStore } from '../../store/ui.store';
import { useWorkspaceStore } from '../../store/workspace.store';
import { Modal } from '../ui/Modal';

export const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeRole = useWorkspaceStore((s) => s.activeRole);
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);
  const isSidebarOpen = useUIStore((s) => s.isSidebarOpen);
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen);
  const addToast = useUIStore((s) => s.addToast);

  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [newWsOpen, setNewWsOpen] = useState(false);
  const [wsName, setWsName] = useState('');

  const { data: workspaces } = useQuery({
    queryKey: ['workspaces'],
    queryFn: workspacesApi.list,
  });

  const { data: projects } = useQuery({
    queryKey: ['projects', activeWorkspaceId],
    queryFn: () => projectsApi.list(activeWorkspaceId!),
    enabled: Boolean(activeWorkspaceId),
  });

  const createProjectMutation = useMutation({
    mutationFn: () =>
      projectsApi.create(activeWorkspaceId!, {
        name: projectName,
        key: projectKey.toUpperCase(),
      }),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects', activeWorkspaceId] });
      setNewProjectOpen(false);
      setProjectName('');
      setProjectKey('');
      addToast({ title: `Project ${project.key} created`, variant: 'success' });
      navigate(`/board/${project._id}`);
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
          ?.error?.message || 'Failed to create project';
      addToast({ title: 'Could not create project', description: msg, variant: 'error' });
    },
  });

  const createWsMutation = useMutation({
    mutationFn: () => workspacesApi.create(wsName),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setActiveWorkspace(res.workspace._id, res.role);
      setNewWsOpen(false);
      setWsName('');
      addToast({ title: `Switched to ${res.workspace.name}`, variant: 'success' });
      navigate('/dashboard');
    },
  });

  const canCreateProject = activeRole && activeRole !== 'viewer';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 border border-transparent'
    }`;

  const content = (
    <aside className="flex h-full w-64 flex-col border-r border-slate-800 bg-slate-900/95">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold shadow">
            <Layers className="h-4 w-4" />
          </div>
          <span className="font-semibold tracking-tight text-slate-100">PulseBoard</span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1 text-slate-400 hover:text-slate-100"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Workspace Switcher */}
      <div className="border-b border-slate-800 p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Workspace
          </span>
          <button
            type="button"
            onClick={() => setNewWsOpen(true)}
            className="text-xs text-indigo-400 hover:text-indigo-300"
          >
            + New
          </button>
        </div>
        <select
          value={activeWorkspaceId || ''}
          onChange={(e) => {
            const selected = workspaces?.find((w) => w.workspace._id === e.target.value);
            if (selected) {
              setActiveWorkspace(selected.workspace._id, selected.role);
              navigate('/dashboard');
            }
          }}
          aria-label="Select workspace"
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
        >
          {(workspaces ?? []).map((m) => (
            <option key={m.workspace._id} value={m.workspace._id}>
              {m.workspace.name} ({m.role})
            </option>
          ))}
        </select>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-6" aria-label="Primary navigation">
        <div className="space-y-1">
          <NavLink to="/dashboard" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </NavLink>
          <NavLink to="/activity" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <Activity className="h-4 w-4" />
            Activity Log
          </NavLink>
          <NavLink to="/members" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <Users className="h-4 w-4" />
            Team & Invites
          </NavLink>
          <NavLink to="/billing" className={navLinkClass} onClick={() => setSidebarOpen(false)}>
            <CreditCard className="h-4 w-4" />
            Billing & Plan
          </NavLink>
        </div>

        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Projects
            </span>
            {canCreateProject && (
              <button
                type="button"
                onClick={() => setNewProjectOpen(true)}
                aria-label="Create project"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="space-y-1">
            {(projects ?? []).map((project) => (
              <NavLink
                key={project._id}
                to={`/board/${project._id}`}
                className={navLinkClass}
                onClick={() => setSidebarOpen(false)}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: project.color }}
                />
                <span className="truncate flex-1">{project.name}</span>
                <span className="text-[11px] font-mono text-slate-500">{project.key}</span>
              </NavLink>
            ))}
            {projects?.length === 0 && (
              <p className="px-3 py-2 text-xs text-slate-500">No projects yet.</p>
            )}
          </div>
        </div>
      </nav>

      {/* New Project Modal */}
      <Modal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} title="Create Project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createProjectMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Project Name</label>
            <input
              required
              minLength={2}
              value={projectName}
              onChange={(e) => {
                setProjectName(e.target.value);
                if (!projectKey) {
                  setProjectKey(
                    e.target.value
                      .replace(/[^a-zA-Z]/g, '')
                      .slice(0, 4)
                      .toUpperCase()
                  );
                }
              }}
              placeholder="e.g. Mobile App"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Project Key (2-8 uppercase letters)
            </label>
            <input
              required
              pattern="[A-Za-z]{2,8}"
              value={projectKey}
              onChange={(e) => setProjectKey(e.target.value.toUpperCase())}
              placeholder="e.g. MOB"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-mono uppercase text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewProjectOpen(false)}
              className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createProjectMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {createProjectMutation.isPending ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* New Workspace Modal */}
      <Modal open={newWsOpen} onClose={() => setNewWsOpen(false)} title="Create Workspace">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createWsMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Workspace Name</label>
            <input
              required
              minLength={2}
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="e.g. Product Design Team"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewWsOpen(false)}
              className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createWsMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{content}</div>
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
