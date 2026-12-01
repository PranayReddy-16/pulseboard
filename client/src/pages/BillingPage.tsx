import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Sparkles } from 'lucide-react';
import { billingApi } from '../api/billing.api';
import { Skeleton } from '../components/ui/Skeleton';
import { useUIStore } from '../store/ui.store';
import { useWorkspaceStore } from '../store/workspace.store';

export const BillingPage: React.FC = () => {
  const workspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const activeRole = useWorkspaceStore((s) => s.activeRole);
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const { data: billing, isLoading } = useQuery({
    queryKey: ['billing', workspaceId],
    queryFn: () => billingApi.getStatus(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const upgradeMutation = useMutation({
    mutationFn: () => billingApi.checkout(workspaceId!),
    onSuccess: (res) => {
      if (res.mode === 'stripe' && res.url) {
        window.location.href = res.url;
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['billing', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      addToast({ title: 'Workspace upgraded to Pro!', variant: 'success' });
    },
  });

  const downgradeMutation = useMutation({
    mutationFn: () => billingApi.downgrade(workspaceId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['billing', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      addToast({ title: 'Workspace switched to Free plan', variant: 'info' });
    },
  });

  if (isLoading || !billing) {
    return <Skeleton className="h-64 rounded-2xl" />;
  }

  const isOwner = activeRole === 'owner';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Billing & Subscription</h1>
        <p className="text-sm text-slate-400">
          Stripe-powered Free & Pro workspace tiers (includes instant test-mode fallback when Stripe keys are omitted)
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Tier */}
        <div
          className={`rounded-2xl border p-6 ${
            billing.plan === 'free'
              ? 'border-indigo-500/60 bg-slate-900'
              : 'border-slate-800 bg-slate-900/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-100">Free</h2>
            {billing.plan === 'free' && (
              <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-semibold text-indigo-300">
                Current Plan
              </span>
            )}
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-100">
            $0 <span className="text-sm font-normal text-slate-400">/ month</span>
          </p>
          <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" /> Up to 3 active projects
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" /> Up to 5 team members
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" /> Real-time Kanban sync
            </li>
          </ul>
          {billing.plan === 'pro' && isOwner && (
            <button
              type="button"
              onClick={() => downgradeMutation.mutate()}
              disabled={downgradeMutation.isPending}
              className="mt-6 w-full rounded-xl border border-slate-700 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Switch to Free
            </button>
          )}
        </div>

        {/* Pro Tier */}
        <div
          className={`rounded-2xl border p-6 ${
            billing.plan === 'pro'
              ? 'border-indigo-500 bg-slate-900'
              : 'border-slate-800 bg-slate-900/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-400" /> Pro
            </h2>
            {billing.plan === 'pro' && (
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                Active
              </span>
            )}
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-100">
            $19 <span className="text-sm font-normal text-slate-400">/ month</span>
          </p>
          <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" /> Unlimited projects
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" /> Unlimited workspace members
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" /> Priority Redis/BullMQ queue alerts
            </li>
          </ul>

          {billing.plan === 'free' && (
            <button
              type="button"
              disabled={!isOwner || upgradeMutation.isPending}
              onClick={() => upgradeMutation.mutate()}
              className="mt-6 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {isOwner
                ? upgradeMutation.isPending
                  ? 'Processing...'
                  : 'Upgrade to Pro'
                : 'Owner Only'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
