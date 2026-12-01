import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');

export const createWorkspaceSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
  }),
};

export const workspaceParamSchema = {
  params: z.object({
    workspaceId: objectId,
  }),
};

export const inviteMemberSchema = {
  params: z.object({
    workspaceId: objectId,
  }),
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    role: z.enum(['admin', 'member', 'viewer']).default('member'),
  }),
};

export const acceptInviteSchema = {
  body: z.object({
    token: z.string().min(10),
  }),
};

export const updateMemberRoleSchema = {
  params: z.object({
    workspaceId: objectId,
    memberId: objectId,
  }),
  body: z.object({
    role: z.enum(['admin', 'member', 'viewer']),
  }),
};

export const removeMemberSchema = {
  params: z.object({
    workspaceId: objectId,
    memberId: objectId,
  }),
};
