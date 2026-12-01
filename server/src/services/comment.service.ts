import { Types } from 'mongoose';
import { Comment } from '../models/Comment';
import { Task } from '../models/Task';
import { emitToWorkspace } from '../sockets';
import { AppError } from '../utils/AppError';
import { buildCursorFilter, formatCursorPage } from '../utils/pagination';
import { activityService } from './activity.service';
import { notificationService } from './notification.service';

export const commentService = {
  async list(workspaceId: string, taskId: string, cursor?: string, limit = 30) {
    const docs = await Comment.find({
      workspaceId: new Types.ObjectId(workspaceId),
      taskId: new Types.ObjectId(taskId),
      ...buildCursorFilter(cursor),
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .populate('authorId', 'name email avatarColor')
      .lean();

    return formatCursorPage(docs, limit);
  },

  async create(workspaceId: string, taskId: string, actorId: string, body: string) {
    const task = await Task.findOne({
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    });
    if (!task) {
      throw AppError.notFound('Task not found');
    }

    const comment = await Comment.create({
      workspaceId: task.workspaceId,
      taskId: task._id,
      authorId: new Types.ObjectId(actorId),
      body,
    });

    const populated = await Comment.findById(comment._id)
      .populate('authorId', 'name email avatarColor')
      .lean();

    await activityService.record({
      workspaceId,
      projectId: task.projectId,
      taskId: task._id,
      actorId,
      action: 'comment.created',
      entityType: 'comment',
      entityId: comment._id,
      metadata: { key: task.key },
    });

    // Notify task creator & assignees except commenter
    const recipients = new Set<string>([
      task.createdBy.toString(),
      ...task.assigneeIds.map((id) => id.toString()),
    ]);
    recipients.delete(actorId);

    for (const userId of recipients) {
      await notificationService.notify({
        workspaceId,
        userId,
        type: 'task_comment',
        title: `New comment on ${task.key}`,
        message: body.slice(0, 120),
        link: `/board/${task.projectId.toString()}?task=${task._id.toString()}`,
      });
    }

    emitToWorkspace(workspaceId, 'comment:created', {
      taskId: task._id.toString(),
      comment: populated,
    });

    return populated;
  },

  async remove(workspaceId: string, commentId: string, actorId: string, isAdminOrOwner: boolean) {
    const comment = await Comment.findOne({
      _id: new Types.ObjectId(commentId),
      workspaceId: new Types.ObjectId(workspaceId),
    });
    if (!comment) {
      throw AppError.notFound('Comment not found');
    }

    if (comment.authorId.toString() !== actorId && !isAdminOrOwner) {
      throw AppError.forbidden('You can only delete your own comments');
    }

    await comment.deleteOne();
  },
};
