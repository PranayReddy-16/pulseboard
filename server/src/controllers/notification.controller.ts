import { Request, Response } from 'express';
import { notificationService } from '../services/notification.service';
import { asyncHandler } from '../utils/asyncHandler';
import { param } from '../utils/params';

export const notificationController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const limit = Math.min(Number(req.query.limit) || 25, 100);
    const data = await notificationService.listForUser(req.user!.id, cursor, limit);
    res.json({ success: true, data });
  }),

  markRead: asyncHandler(async (req: Request, res: Response) => {
    const notification = await notificationService.markAsRead(req.user!.id, param(req.params.id));
    res.json({ success: true, data: { notification } });
  }),

  markAllRead: asyncHandler(async (req: Request, res: Response) => {
    await notificationService.markAllAsRead(req.user!.id);
    res.json({ success: true, data: { updated: true } });
  }),
};
