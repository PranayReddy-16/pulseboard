import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { IWorkspaceMember, ROLE_HIERARCHY, WorkspaceMember, WorkspaceRole } from '../models/WorkspaceMember';
import { AppError } from '../utils/AppError';
import { param } from '../utils/params';

declare global {
  namespace Express {
    interface Request {
      workspaceMember?: IWorkspaceMember;
      workspaceId?: string;
    }
  }
}

export function requireWorkspaceRole(minRole: WorkspaceRole) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        return next(AppError.unauthorized());
      }

      const workspaceId =
        param(req.params.workspaceId) ||
        (typeof req.query.workspaceId === 'string' ? req.query.workspaceId : undefined) ||
        (req.body?.workspaceId as string | undefined);

      if (!workspaceId || !Types.ObjectId.isValid(workspaceId)) {
        return next(AppError.badRequest('Valid workspaceId is required'));
      }

      const member = await WorkspaceMember.findOne({
        workspaceId: new Types.ObjectId(workspaceId),
        userId: new Types.ObjectId(req.user.id),
      });

      if (!member) {
        return next(AppError.forbidden('You are not a member of this workspace'));
      }

      if (ROLE_HIERARCHY[member.role] < ROLE_HIERARCHY[minRole]) {
        return next(
          AppError.forbidden(`Requires at least "${minRole}" role in this workspace`)
        );
      }

      req.workspaceMember = member;
      req.workspaceId = workspaceId;
      next();
    } catch (err) {
      next(err);
    }
  };
}
