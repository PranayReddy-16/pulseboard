import { Request, Response } from 'express';
import { analyticsService } from '../services/analytics.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const analyticsController = {
  getWorkspaceAnalytics: asyncHandler(async (req: Request, res: Response) => {
    const projectId =
      typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
    const analytics = await analyticsService.getWorkspaceAnalytics(
      param(req.params.workspaceId),
      projectId
    );
    res.json({ success: true, data: { analytics } });
  }),
};
