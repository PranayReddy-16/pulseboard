import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { workspacesApi } from '../api/workspaces.api';
import { useWorkspaceStore } from '../store/workspace.store';

export const AcceptInvitePage: React.FC = () => {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Joining workspace...');
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Invitation token is missing.');
      return;
    }
    workspacesApi
      .acceptInvite(token)
      .then((res) => {
        setActiveWorkspace(res.workspaceId, res.role);
        setStatus('success');
        setMessage('Invitation accepted! Redirecting...');
        setTimeout(() => navigate('/dashboard'), 1200);
      })
      .catch((err: unknown) => {
        const msg =
          (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
            ?.error?.message || 'Unable to accept invitation';
        setStatus('error');
        setMessage(msg);
      });
  }, [token, navigate, setActiveWorkspace]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
        <h1 className="text-xl font-bold text-slate-100 mb-2">Workspace Invitation</h1>
        <p
          className={`text-sm mb-6 ${
            status === 'success'
              ? 'text-emerald-400'
              : status === 'error'
                ? 'text-rose-400'
                : 'text-slate-400'
          }`}
        >
          {message}
        </p>
        <Link to="/dashboard" className="text-sm text-indigo-400 hover:underline">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};
