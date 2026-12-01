import mongoose, { Document, Schema, Types } from 'mongoose';
import { WorkspaceRole } from './WorkspaceMember';

export interface IWorkspaceInvite extends Document {
  workspaceId: Types.ObjectId;
  email: string;
  role: Exclude<WorkspaceRole, 'owner'>;
  tokenHash: string;
  invitedBy: Types.ObjectId;
  expiresAt: Date;
  acceptedAt?: Date | null;
  createdAt: Date;
}

const workspaceInviteSchema = new Schema<IWorkspaceInvite>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ['admin', 'member', 'viewer'], default: 'member' },
    tokenHash: { type: String, required: true, unique: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

workspaceInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
workspaceInviteSchema.index({ workspaceId: 1, email: 1 });

export const WorkspaceInvite = mongoose.model<IWorkspaceInvite>('WorkspaceInvite', workspaceInviteSchema);
