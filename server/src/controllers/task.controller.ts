import { Request, Response } from 'express';
import { taskService } from '../services/task.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const taskController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const query = req.query as {
      projectId?: string;
      status?: string;
      priority?: string;
      assigneeId?: string;
      label?: string;
      q?: string;
      cursor?: string;
      limit?: number;
    };
    const result = await taskService.list(param(req.params.workspaceId), {
      ...query,
      limit: Number(query.limit) || 100,
    });
    res.json({ success: true, data: result });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.getById(
      param(req.params.workspaceId),
      param(req.params.taskId)
    );
    res.json({ success: true, data: { task } });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.create(param(req.params.workspaceId), req.user!.id, req.body);
    res.status(201).json({ success: true, data: { task } });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.update(
      param(req.params.workspaceId),
      param(req.params.taskId),
      req.user!.id,
      req.body
    );
    res.json({ success: true, data: { task } });
  }),

  move: asyncHandler(async (req: Request, res: Response) => {
    const task = await taskService.move(
      param(req.params.workspaceId),
      param(req.params.taskId),
      req.user!.id,
      req.body
    );
    res.json({ success: true, data: { task } });
  }),

  uploadAttachment: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw AppError.badRequest('File attachment is required');
    }
    const task = await taskService.addAttachment(
      param(req.params.workspaceId),
      param(req.params.taskId),
      req.user!.id,
      req.file
    );
    res.status(201).json({ success: true, data: { task } });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await taskService.remove(
      param(req.params.workspaceId),
      param(req.params.taskId),
      req.user!.id
    );
    res.json({ success: true, data: { deleted: true } });
  }),
};
