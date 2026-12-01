import { Request, Response } from 'express';
import { activityService } from '../services/activity.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const activityController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const taskId = typeof req.query.taskId === 'string' ? req.query.taskId : undefined;
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const data = await activityService.listWorkspaceActivity(
      param(req.params.workspaceId),
      cursor,
      limit,
      taskId
    );
    res.json({ success: true, data });
  }),
};
