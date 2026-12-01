import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IComment extends Document {
  workspaceId: Types.ObjectId;
  taskId: Types.ObjectId;
  authorId: Types.ObjectId;
  body: string;
  editedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 4000 },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

commentSchema.index({ taskId: 1, createdAt: -1, _id: -1 });

export const Comment = mongoose.model<IComment>('Comment', commentSchema);
