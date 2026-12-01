import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');

export const createTaskSchema = {
  params: z.object({
    workspaceId: objectId,
  }),
  body: z.object({
    projectId: objectId,
    title: z.string().trim().min(1).max(200),
    description: z.string().max(10000).optional().default(''),
    status: z.enum(TASK_STATUSES as [string, ...string[]]).optional().default('todo'),
    priority: z.enum(TASK_PRIORITIES as [string, ...string[]]).optional().default('medium'),
    assigneeIds: z.array(objectId).optional().default([]),
    labels: z.array(z.string().trim().min(1).max(32)).max(10).optional().default([]),
    dueDate: z.string().datetime().nullable().optional(),
  }),
};

export const updateTaskSchema = {
  params: z.object({
    workspaceId: objectId,
    taskId: objectId,
  }),
  body: z.object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(10000).optional(),
    status: z.enum(TASK_STATUSES as [string, ...string[]]).optional(),
    priority: z.enum(TASK_PRIORITIES as [string, ...string[]]).optional(),
    assigneeIds: z.array(objectId).optional(),
    labels: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
    dueDate: z.string().datetime().nullable().optional(),
    expectedVersion: z.number().int().positive().optional(),
  }),
};

export const moveTaskSchema = {
  params: z.object({
    workspaceId: objectId,
    taskId: objectId,
  }),
  body: z.object({
    status: z.enum(TASK_STATUSES as [string, ...string[]]),
    position: z.number().finite(),
    expectedVersion: z.number().int().positive().optional(),
  }),
};

export const listTasksQuerySchema = {
  params: z.object({
    workspaceId: objectId,
  }),
  query: z.object({
    projectId: objectId.optional(),
    status: z.enum(TASK_STATUSES as [string, ...string[]]).optional(),
    priority: z.enum(TASK_PRIORITIES as [string, ...string[]]).optional(),
    assigneeId: objectId.optional(),
    label: z.string().optional(),
    q: z.string().trim().max(120).optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional().default(100),
  }),
};

export const createCommentSchema = {
  params: z.object({
    workspaceId: objectId,
    taskId: objectId,
  }),
  body: z.object({
    body: z.string().trim().min(1).max(4000),
  }),
};
