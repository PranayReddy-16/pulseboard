import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');

export const checkoutSchema = {
  params: z.object({
    workspaceId: objectId,
  }),
  body: z.object({
    plan: z.enum(['pro']),
    successUrl: z.string().url().optional(),
    cancelUrl: z.string().url().optional(),
  }),
};
