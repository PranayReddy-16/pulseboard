import { Types } from 'mongoose';
import Stripe from 'stripe';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { Workspace } from '../models/Workspace';
import { AppError } from '../utils/AppError';
import { activityService } from './activity.service';

const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY)
  : null;

export const billingService = {
  getBillingStatus(workspace: {
    plan: 'free' | 'pro';
    subscriptionStatus?: string | null;
    stripeCustomerId?: string | null;
  }) {
    return {
      plan: workspace.plan,
      subscriptionStatus: workspace.subscriptionStatus ?? (workspace.plan === 'pro' ? 'active' : 'free'),
      stripeConfigured: Boolean(stripe && env.STRIPE_PRO_PRICE_ID),
      limits:
        workspace.plan === 'pro'
          ? { maxProjects: null, maxMembers: null }
          : { maxProjects: 3, maxMembers: 5 },
    };
  },

  async createCheckoutSession(
    workspaceId: string,
    actorId: string,
    actorEmail: string,
    urls?: { successUrl?: string; cancelUrl?: string }
  ) {
    const workspace = await Workspace.findById(new Types.ObjectId(workspaceId));
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    const successUrl = urls?.successUrl ?? `${env.CLIENT_URL}/billing?checkout=success`;
    const cancelUrl = urls?.cancelUrl ?? `${env.CLIENT_URL}/billing?checkout=cancel`;

    // Real Stripe checkout when configured
    if (stripe && env.STRIPE_PRO_PRICE_ID) {
      let customerId = workspace.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: actorEmail,
          metadata: { workspaceId: workspace._id.toString() },
        });
        customerId = customer.id;
        workspace.stripeCustomerId = customerId;
        await workspace.save();
      }

      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer: customerId,
        line_items: [{ price: env.STRIPE_PRO_PRICE_ID, quantity: 1 }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: { workspaceId: workspace._id.toString() },
      });

      return { mode: 'stripe' as const, url: session.url, sessionId: session.id };
    }

    // Demo / test-mode instant checkout fallback when Stripe keys are omitted
    workspace.plan = 'pro';
    workspace.subscriptionStatus = 'active_demo';
    await workspace.save();

    await activityService.record({
      workspaceId: workspace._id,
      actorId,
      action: 'billing.upgraded_to_pro',
      entityType: 'billing',
      entityId: workspace._id,
      metadata: { mode: 'demo' },
    });

    return {
      mode: 'demo' as const,
      url: successUrl,
      workspace,
    };
  },

  async downgradeToFree(workspaceId: string, actorId: string) {
    const workspace = await Workspace.findById(new Types.ObjectId(workspaceId));
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    if (stripe && workspace.stripeSubscriptionId) {
      await stripe.subscriptions.cancel(workspace.stripeSubscriptionId);
    }

    workspace.plan = 'free';
    workspace.subscriptionStatus = 'canceled';
    workspace.stripeSubscriptionId = null;
    await workspace.save();

    await activityService.record({
      workspaceId: workspace._id,
      actorId,
      action: 'billing.downgraded_to_free',
      entityType: 'billing',
      entityId: workspace._id,
    });

    return workspace;
  },

  async handleWebhook(rawBody: Buffer, signature: string | undefined) {
    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
      throw AppError.badRequest('Stripe webhook is not configured on this server');
    }
    if (!signature) {
      throw AppError.badRequest('Missing stripe-signature header');
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      throw AppError.badRequest(
        `Webhook signature verification failed: ${err instanceof Error ? err.message : 'invalid'}`
      );
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const workspaceId = session.metadata?.workspaceId;
      if (workspaceId && Types.ObjectId.isValid(workspaceId)) {
        await Workspace.findByIdAndUpdate(workspaceId, {
          $set: {
            plan: 'pro',
            stripeCustomerId: typeof session.customer === 'string' ? session.customer : null,
            stripeSubscriptionId:
              typeof session.subscription === 'string' ? session.subscription : null,
            subscriptionStatus: 'active',
          },
        });
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object as Stripe.Subscription;
      await Workspace.findOneAndUpdate(
        { stripeSubscriptionId: sub.id },
        {
          $set: {
            plan: 'free',
            subscriptionStatus: 'canceled',
            stripeSubscriptionId: null,
          },
        }
      );
    }

    logger.info({ eventType: event.type }, 'Processed Stripe webhook');
    return { received: true };
  },
};
