import { Request, Response } from 'express';
import { projectService } from '../services/project.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const projectController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const projects = await projectService.list(param(req.params.workspaceId));
    res.json({ success: true, data: { projects } });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const project = await projectService.create(
      param(req.params.workspaceId),
      req.user!.id,
      req.body
    );
    res.status(201).json({ success: true, data: { project } });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const project = await projectService.update(
      param(req.params.workspaceId),
      param(req.params.projectId),
      req.user!.id,
      req.body
    );
    res.json({ success: true, data: { project } });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await projectService.remove(
      param(req.params.workspaceId),
      param(req.params.projectId),
      req.user!.id
    );
    res.json({ success: true, data: { deleted: true } });
  }),
};
