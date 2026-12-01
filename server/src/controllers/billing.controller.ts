import { Request, Response } from 'express';
import { Workspace } from '../models/Workspace';
import { billingService } from '../services/billing.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const billingController = {
  status: asyncHandler(async (req: Request, res: Response) => {
    const workspace = await Workspace.findById(param(req.params.workspaceId)).lean();
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }
    const billing = billingService.getBillingStatus(workspace);
    res.json({ success: true, data: { billing } });
  }),

  checkout: asyncHandler(async (req: Request, res: Response) => {
    const result = await billingService.createCheckoutSession(
      param(req.params.workspaceId),
      req.user!.id,
      req.user!.email,
      req.body
    );
    res.json({ success: true, data: result });
  }),

  downgrade: asyncHandler(async (req: Request, res: Response) => {
    const workspace = await billingService.downgradeToFree(
      param(req.params.workspaceId),
      req.user!.id
    );
    res.json({ success: true, data: { workspace } });
  }),

  webhook: asyncHandler(async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string | undefined;
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body ?? {}));
    const result = await billingService.handleWebhook(rawBody, sig);
    res.json(result);
  }),
};
