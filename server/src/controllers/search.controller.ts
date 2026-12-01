import { Request, Response } from 'express';
import { searchService } from '../services/search.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const searchController = {
  search: asyncHandler(async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
    const projectId =
      typeof req.query.projectId === 'string' ? req.query.projectId : undefined;

    const results = await searchService.globalSearch(param(req.params.workspaceId), q, {
      status,
      priority,
      projectId,
    });
    res.json({ success: true, data: results });
  }),
};
