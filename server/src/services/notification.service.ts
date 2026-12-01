import { Types } from 'mongoose';
import { Notification, NotificationType } from '../models/Notification';
import { emitToUser } from '../sockets';
import { AppError } from '../utils/AppError';
import { buildCursorFilter, formatCursorPage } from '../utils/pagination';

export interface CreateNotificationInput {
  workspaceId: string | Types.ObjectId;
  userId: string | Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}

export const notificationService = {
  async notify(input: CreateNotificationInput) {
    const doc = await Notification.create({
      workspaceId: new Types.ObjectId(input.workspaceId),
      userId: new Types.ObjectId(input.userId),
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link ?? '',
    });

    emitToUser(input.userId.toString(), 'notification:new', doc.toObject());
    return doc;
  },

  async listForUser(userId: string, cursor?: string, limit = 25) {
    const uid = new Types.ObjectId(userId);
    const [docs, unreadCount] = await Promise.all([
      Notification.find({ userId: uid, ...buildCursorFilter(cursor) })
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .lean(),
      Notification.countDocuments({ userId: uid, readAt: null }),
    ]);

    return {
      ...formatCursorPage(docs, limit),
      unreadCount,
    };
  },

  async markAsRead(userId: string, notificationId: string) {
    const doc = await Notification.findOneAndUpdate(
      { _id: new Types.ObjectId(notificationId), userId: new Types.ObjectId(userId) },
      { $set: { readAt: new Date() } },
      { new: true }
    );
    if (!doc) {
      throw AppError.notFound('Notification not found');
    }
    return doc;
  },

  async markAllAsRead(userId: string) {
    await Notification.updateMany(
      { userId: new Types.ObjectId(userId), readAt: null },
      { $set: { readAt: new Date() } }
    );
  },
};
