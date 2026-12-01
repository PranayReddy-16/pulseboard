import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IProject extends Document {
  workspaceId: Types.ObjectId;
  name: string;
  key: string;
  description: string;
  color: string;
  taskSequence: number;
  createdBy: Types.ObjectId;
  archived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    key: { type: String, required: true, uppercase: true, trim: true, minlength: 2, maxlength: 8 },
    description: { type: String, default: '', maxlength: 500 },
    color: { type: String, default: '#6366f1' },
    taskSequence: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

projectSchema.index({ workspaceId: 1, key: 1 }, { unique: true });

export const Project = mongoose.model<IProject>('Project', projectSchema);
