import mongoose, { Document, Schema, Types } from 'mongoose';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export const TASK_STATUSES: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'in_review', 'done'];
export const TASK_PRIORITIES: TaskPriority[] = ['urgent', 'high', 'medium', 'low'];

export interface ITaskAttachment {
  _id?: Types.ObjectId;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedBy: Types.ObjectId;
  uploadedAt: Date;
}

export interface ITask extends Document {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  key: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  assigneeIds: Types.ObjectId[];
  labels: string[];
  dueDate?: Date | null;
  attachments: ITaskAttachment[];
  createdBy: Types.ObjectId;
  completedAt?: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<ITaskAttachment>(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const taskSchema = new Schema<ITask>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    key: { type: String, required: true },
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    description: { type: String, default: '', maxlength: 10000 },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'todo',
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'medium',
    },
    position: { type: Number, required: true, default: 1000 },
    assigneeIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    labels: [{ type: String, trim: true, maxlength: 32 }],
    dueDate: { type: Date, default: null },
    attachments: { type: [attachmentSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    completedAt: { type: Date, default: null },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

taskSchema.index({ projectId: 1, status: 1, position: 1 });
taskSchema.index({ workspaceId: 1, key: 1 }, { unique: true });
taskSchema.index({ workspaceId: 1, dueDate: 1 });
taskSchema.index({ workspaceId: 1, assigneeIds: 1 });
taskSchema.index({ workspaceId: 1, createdAt: -1, _id: -1 });
taskSchema.index(
  { title: 'text', description: 'text', key: 'text', labels: 'text' },
  { weights: { key: 10, title: 6, labels: 4, description: 2 }, name: 'task_global_text_idx' }
);

export const Task = mongoose.model<ITask>('Task', taskSchema);
