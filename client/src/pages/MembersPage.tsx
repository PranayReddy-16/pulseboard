import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MailPlus, Trash2, Shield } from 'lucide-react';
import { workspacesApi } from '../api/workspaces.api';
import { Skeleton } from '../components/ui/Skeleton';
import { useUIStore } from '../store/ui.store';
import { useWorkspaceStore } from '../store/workspace.store';

export const MembersPage: React.FC = () => {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeRole = useWorkspaceStore((s) => s.activeRole);
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'member' | 'viewer'>('member');
  const [lastInviteToken, setLastInviteToken] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['workspace-details', workspaceId],
    queryFn: () => workspacesApi.getDetails(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const inviteMutation = useMutation({
    mutationFn: () => workspacesApi.invite(workspaceId!, email, role),
    onSuccess: (invite) => {
      queryClient.invalidateQueries({ queryKey: ['workspace-details', workspaceId] });
      setEmail('');
      if (invite.inviteToken) setLastInviteToken(invite.inviteToken);
      addToast({ title: `Invitation sent to ${invite.email}`, variant: 'success' });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
          ?.error?.message || 'Could not send invite';
      addToast({ title: 'Invite failed', description: msg, variant: 'error' });
    },
  });

  const roleMutation = useMutation({
    mutationFn: (vars: { memberId: string; role: 'admin' | 'member' | 'viewer' }) =>
      workspacesApi.updateMemberRole(workspaceId!, vars.memberId, vars.role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-details', workspaceId] });
      addToast({ title: 'Role updated', variant: 'success' });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (memberId: string) => workspacesApi.removeMember(workspaceId!, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-details', workspaceId] });
      addToast({ title: 'Member removed', variant: 'info' });
    },
  });

  const isAdminOrOwner = activeRole === 'owner' || activeRole === 'admin';

  if (isLoading || !workspaceId) {
    return <Skeleton className="h-64 rounded-2xl" />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Team & Role Permissions</h1>
        <p className="text-sm text-slate-400">
          Invite collaborators via email links and manage workspace RBAC roles
        </p>
      </div>

      {isAdminOrOwner && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <MailPlus className="h-4 w-4 text-indigo-400" /> Invite Team Member
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              inviteMutation.mutate();
            }}
            className="flex flex-wrap gap-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
              className="flex-1 min-w-56 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'member' | 'viewer')}
              aria-label="Invite role"
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-slate-100"
            >
              <option value="admin">Admin</option>
              <option value="member">Member</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="submit"
              disabled={inviteMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              Send Invite
            </button>
          </form>

          {lastInviteToken && (
            <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs text-indigo-200">
              Dev invite link:{' '}
              <code className="break-all">
                {window.location.origin}/accept-invite?token={lastInviteToken}
              </code>
            </div>
          )}
        </div>
      )}

      {/* Members Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="border-b border-slate-800 px-5 py-3.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-200">
            Members ({data?.members.length ?? 0})
          </h2>
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Shield className="h-3.5 w-3.5" /> Your role: {activeRole}
          </span>
        </div>
        <div className="divide-y divide-slate-800">
          {(data?.members ?? []).map((member) => (
            <div key={member._id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: member.userId.avatarColor }}
                >
                  {member.userId.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100 truncate">
                    {member.userId.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">{member.userId.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {member.role === 'owner' || !isAdminOrOwner ? (
                  <span className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium capitalize text-slate-300">
                    {member.role}
                  </span>
                ) : (
                  <>
                    <select
                      value={member.role}
                      onChange={(e) =>
                        roleMutation.mutate({
                          memberId: member._id,
                          role: e.target.value as 'admin' | 'member' | 'viewer',
                        })
                      }
                      aria-label={`Change role for ${member.userId.name}`}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200"
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeMutation.mutate(member._id)}
                      aria-label={`Remove ${member.userId.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
