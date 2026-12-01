import { Request, Response } from 'express';
import { commentService } from '../services/comment.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const commentController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const data = await commentService.list(
      param(req.params.workspaceId),
      param(req.params.taskId),
      cursor,
      limit
    );
    res.json({ success: true, data });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const comment = await commentService.create(
      param(req.params.workspaceId),
      param(req.params.taskId),
      req.user!.id,
      req.body.body
    );
    res.status(201).json({ success: true, data: { comment } });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const role = req.workspaceMember!.role;
    const isAdminOrOwner = role === 'owner' || role === 'admin';
    await commentService.remove(
      param(req.params.workspaceId),
      param(req.params.commentId),
      req.user!.id,
      isAdminOrOwner
    );
    res.json({ success: true, data: { deleted: true } });
  }),
};
