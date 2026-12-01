import { Types } from 'mongoose';
import { ActivityLog, IActivityLog } from '../models/ActivityLog';
import { buildCursorFilter, formatCursorPage } from '../utils/pagination';

export interface RecordActivityInput {
  workspaceId: string | Types.ObjectId;
  projectId?: string | Types.ObjectId | null;
  taskId?: string | Types.ObjectId | null;
  actorId: string | Types.ObjectId;
  action: string;
  entityType: IActivityLog['entityType'];
  entityId: string | Types.ObjectId;
  metadata?: Record<string, unknown>;
}

export const activityService = {
  async record(input: RecordActivityInput) {
    return ActivityLog.create({
      workspaceId: new Types.ObjectId(input.workspaceId),
      projectId: input.projectId ? new Types.ObjectId(input.projectId) : null,
      taskId: input.taskId ? new Types.ObjectId(input.taskId) : null,
      actorId: new Types.ObjectId(input.actorId),
      action: input.action,
      entityType: input.entityType,
      entityId: new Types.ObjectId(input.entityId),
      metadata: input.metadata ?? {},
    });
  },

  async listWorkspaceActivity(workspaceId: string, cursor?: string, limit = 30, taskId?: string) {
    const filter: Record<string, unknown> = {
      workspaceId: new Types.ObjectId(workspaceId),
      ...buildCursorFilter(cursor),
    };
    if (taskId && Types.ObjectId.isValid(taskId)) {
      filter.taskId = new Types.ObjectId(taskId);
    }

    const docs = await ActivityLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .populate('actorId', 'name email avatarColor')
      .lean();

    return formatCursorPage(docs, limit);
  },
};
