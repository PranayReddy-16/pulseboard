import { Request, Response } from 'express';
import { workspaceService } from '../services/workspace.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const workspaceController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const workspaces = await workspaceService.listForUser(req.user!.id);
    res.json({ success: true, data: { workspaces } });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const result = await workspaceService.create(req.user!.id, req.body.name);
    res.status(201).json({ success: true, data: result });
  }),

  getDetails: asyncHandler(async (req: Request, res: Response) => {
    const data = await workspaceService.getDetails(
      param(req.params.workspaceId),
      req.workspaceMember!.role
    );
    res.json({ success: true, data });
  }),

  inviteMember: asyncHandler(async (req: Request, res: Response) => {
    const invite = await workspaceService.inviteMember(
      param(req.params.workspaceId),
      req.user!.id,
      req.body.email,
      req.body.role
    );
    res.status(201).json({ success: true, data: { invite } });
  }),

  acceptInvite: asyncHandler(async (req: Request, res: Response) => {
    const result = await workspaceService.acceptInvite(req.user!.id, req.body.token);
    res.json({ success: true, data: result });
  }),

  updateMemberRole: asyncHandler(async (req: Request, res: Response) => {
    const member = await workspaceService.updateMemberRole(
      param(req.params.workspaceId),
      req.user!.id,
      req.workspaceMember!.role,
      param(req.params.memberId),
      req.body.role
    );
    res.json({ success: true, data: { member } });
  }),

  removeMember: asyncHandler(async (req: Request, res: Response) => {
    await workspaceService.removeMember(
      param(req.params.workspaceId),
      req.user!.id,
      req.workspaceMember!.role,
      param(req.params.memberId)
    );
    res.json({ success: true, data: { removed: true } });
  }),
};
