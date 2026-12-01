import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IActivityLog extends Document {
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId | null;
  taskId?: Types.ObjectId | null;
  actorId: Types.ObjectId;
  action: string;
  entityType: 'workspace' | 'project' | 'task' | 'comment' | 'member' | 'billing';
  entityId: Types.ObjectId;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const activityLogSchema = new Schema<IActivityLog>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    entityType: {
      type: String,
      enum: ['workspace', 'project', 'task', 'comment', 'member', 'billing'],
      required: true,
    },
    entityId: { type: Schema.Types.ObjectId, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activityLogSchema.index({ workspaceId: 1, createdAt: -1, _id: -1 });
activityLogSchema.index({ taskId: 1, createdAt: -1, _id: -1 });

export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', activityLogSchema);
