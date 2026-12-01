import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');

export const createProjectSchema = {
  params: z.object({
    workspaceId: objectId,
  }),
  body: z.object({
    name: z.string().trim().min(2).max(80),
    key: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2,8}$/, 'Project key must be 2-8 uppercase letters'),
    description: z.string().trim().max(500).optional().default(''),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional()
      .default('#6366f1'),
  }),
};

export const updateProjectSchema = {
  params: z.object({
    workspaceId: objectId,
    projectId: objectId,
  }),
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    archived: z.boolean().optional(),
  }),
};
