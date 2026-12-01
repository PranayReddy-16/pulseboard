import { Types } from 'mongoose';
import { Comment } from '../models/Comment';
import { Project } from '../models/Project';
import { ITaskAttachment, Task, TaskPriority, TaskStatus } from '../models/Task';
import { User } from '../models/User';
import { emitToWorkspace } from '../sockets';
import { AppError } from '../utils/AppError';
import { buildCursorFilter, formatCursorPage } from '../utils/pagination';
import { activityService } from './activity.service';
import { cacheService } from './cache.service';
import { enqueueEmail } from './email.service';
import { notificationService } from './notification.service';

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeIds?: string[];
  labels?: string[];
  dueDate?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeIds?: string[];
  labels?: string[];
  dueDate?: string | null;
  expectedVersion?: number;
}

const POPULATE_TASK_FIELDS = [
  { path: 'assigneeIds', select: 'name email avatarColor' },
  { path: 'createdBy', select: 'name email avatarColor' },
];

export const taskService = {
  async list(
    workspaceId: string,
    filters: {
      projectId?: string;
      status?: string;
      priority?: string;
      assigneeId?: string;
      label?: string;
      q?: string;
      cursor?: string;
      limit: number;
    }
  ) {
    const query: Record<string, unknown> = {
      workspaceId: new Types.ObjectId(workspaceId),
      ...buildCursorFilter(filters.cursor),
    };

    if (filters.projectId) query.projectId = new Types.ObjectId(filters.projectId);
    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.assigneeId) query.assigneeIds = new Types.ObjectId(filters.assigneeId);
    if (filters.label) query.labels = filters.label;
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    const docs = await Task.find(query)
      .sort(filters.projectId ? { position: 1, createdAt: -1 } : { createdAt: -1, _id: -1 })
      .limit(filters.limit + 1)
      .populate(POPULATE_TASK_FIELDS)
      .lean();

    return formatCursorPage(docs, filters.limit);
  },

  async getById(workspaceId: string, taskId: string) {
    const task = await Task.findOne({
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    })
      .populate(POPULATE_TASK_FIELDS)
      .lean();

    if (!task) {
      throw AppError.notFound('Task not found');
    }

    return task;
  },

  async create(workspaceId: string, actorId: string, input: CreateTaskInput) {
    const project = await Project.findOneAndUpdate(
      {
        _id: new Types.ObjectId(input.projectId),
        workspaceId: new Types.ObjectId(workspaceId),
      },
      { $inc: { taskSequence: 1 } },
      { new: true }
    );

    if (!project) {
      throw AppError.notFound('Project not found in this workspace');
    }

    const status = input.status ?? 'todo';
    const lastTaskInCol = await Task.findOne({ projectId: project._id, status })
      .sort({ position: -1 })
      .select('position')
      .lean();
    const position = lastTaskInCol ? lastTaskInCol.position + 1000 : 1000;

    const assigneeObjectIds = (input.assigneeIds ?? []).map((id) => new Types.ObjectId(id));

    const created = await Task.create({
      workspaceId: new Types.ObjectId(workspaceId),
      projectId: project._id,
      key: `${project.key}-${project.taskSequence}`,
      title: input.title,
      description: input.description ?? '',
      status,
      priority: input.priority ?? 'medium',
      position,
      assigneeIds: assigneeObjectIds,
      labels: input.labels ?? [],
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      createdBy: new Types.ObjectId(actorId),
      completedAt: status === 'done' ? new Date() : null,
    });

    const populated = await Task.findById(created._id).populate(POPULATE_TASK_FIELDS).lean();

    await Promise.all([
      activityService.record({
        workspaceId,
        projectId: project._id,
        taskId: created._id,
        actorId,
        action: 'task.created',
        entityType: 'task',
        entityId: created._id,
        metadata: { key: created.key, title: created.title, status },
      }),
      cacheService.invalidatePrefix(`analytics:${workspaceId}`),
    ]);

    for (const assigneeId of input.assigneeIds ?? []) {
      if (assigneeId !== actorId) {
        await notificationService.notify({
          workspaceId,
          userId: assigneeId,
          type: 'task_assigned',
          title: `Assigned to ${created.key}`,
          message: created.title,
          link: `/board/${project._id.toString()}?task=${created._id.toString()}`,
        });

        const assignee = await User.findById(assigneeId).select('email name').lean();
        if (assignee) {
          await enqueueEmail({
            to: assignee.email,
            subject: `[PulseBoard] You were assigned to ${created.key}: ${created.title}`,
            text: `Hi ${assignee.name}, you have been assigned to ${created.key} (${created.title}).`,
            html: `<p>Hi ${assignee.name},</p><p>You were assigned to <strong>${created.key}</strong>: ${created.title}.</p>`,
          });
        }
      }
    }

    emitToWorkspace(workspaceId, 'task:created', populated);
    return populated;
  },

  async update(
    workspaceId: string,
    taskId: string,
    actorId: string,
    input: UpdateTaskInput
  ) {
    const { expectedVersion, ...updates } = input;
    const filter: Record<string, unknown> = {
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    };
    if (expectedVersion !== undefined) {
      filter.version = expectedVersion;
    }

    const existing = await Task.findOne({
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    }).lean();

    if (!existing) {
      throw AppError.notFound('Task not found');
    }

    const setPayload: Record<string, unknown> = {};
    if (updates.title !== undefined) setPayload.title = updates.title;
    if (updates.description !== undefined) setPayload.description = updates.description;
    if (updates.priority !== undefined) setPayload.priority = updates.priority;
    if (updates.labels !== undefined) setPayload.labels = updates.labels;
    if (updates.dueDate !== undefined) {
      setPayload.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
    }
    if (updates.assigneeIds !== undefined) {
      setPayload.assigneeIds = updates.assigneeIds.map((id) => new Types.ObjectId(id));
    }
    if (updates.status !== undefined) {
      setPayload.status = updates.status;
      setPayload.completedAt = updates.status === 'done' ? new Date() : null;
    }

    const updated = await Task.findOneAndUpdate(
      filter,
      { $set: setPayload, $inc: { version: 1 } },
      { new: true }
    )
      .populate(POPULATE_TASK_FIELDS)
      .lean();

    if (!updated) {
      const latest = await Task.findById(taskId).populate(POPULATE_TASK_FIELDS).lean();
      throw AppError.conflict(
        'This task was updated by another teammate. Reloaded latest state.',
        { latest },
        'VERSION_CONFLICT'
      );
    }

    await Promise.all([
      activityService.record({
        workspaceId,
        projectId: existing.projectId,
        taskId: existing._id,
        actorId,
        action: 'task.updated',
        entityType: 'task',
        entityId: existing._id,
        metadata: { key: existing.key, changedFields: Object.keys(setPayload) },
      }),
      cacheService.invalidatePrefix(`analytics:${workspaceId}`),
    ]);

    if (updates.assigneeIds) {
      const prevSet = new Set(existing.assigneeIds.map((id) => id.toString()));
      for (const nextId of updates.assigneeIds) {
        if (!prevSet.has(nextId) && nextId !== actorId) {
          await notificationService.notify({
            workspaceId,
            userId: nextId,
            type: 'task_assigned',
            title: `Assigned to ${existing.key}`,
            message: updated.title,
            link: `/board/${existing.projectId.toString()}?task=${existing._id.toString()}`,
          });
        }
      }
    }

    emitToWorkspace(workspaceId, 'task:updated', updated);
    return updated;
  },

  async move(
    workspaceId: string,
    taskId: string,
    actorId: string,
    input: { status: TaskStatus; position: number; expectedVersion?: number }
  ) {
    const filter: Record<string, unknown> = {
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    };
    if (input.expectedVersion !== undefined) {
      filter.version = input.expectedVersion;
    }

    const existing = await Task.findOne({
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    }).lean();

    if (!existing) {
      throw AppError.notFound('Task not found');
    }

    const updated = await Task.findOneAndUpdate(
      filter,
      {
        $set: {
          status: input.status,
          position: input.position,
          completedAt: input.status === 'done' ? new Date() : null,
        },
        $inc: { version: 1 },
      },
      { new: true }
    )
      .populate(POPULATE_TASK_FIELDS)
      .lean();

    if (!updated) {
      const latest = await Task.findById(taskId).populate(POPULATE_TASK_FIELDS).lean();
      throw AppError.conflict(
        'Concurrent card move detected; synced latest position.',
        { latest },
        'VERSION_CONFLICT'
      );
    }

    await Promise.all([
      activityService.record({
        workspaceId,
        projectId: existing.projectId,
        taskId: existing._id,
        actorId,
        action: 'task.moved',
        entityType: 'task',
        entityId: existing._id,
        metadata: {
          key: existing.key,
          fromStatus: existing.status,
          toStatus: input.status,
        },
      }),
      cacheService.invalidatePrefix(`analytics:${workspaceId}`),
    ]);

    emitToWorkspace(workspaceId, 'task:moved', {
      task: updated,
      actorId,
    });

    return updated;
  },

  async addAttachment(
    workspaceId: string,
    taskId: string,
    actorId: string,
    file: Express.Multer.File
  ) {
    const attachment: ITaskAttachment = {
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: `/uploads/${file.filename}`,
      uploadedBy: new Types.ObjectId(actorId),
      uploadedAt: new Date(),
    };

    const updated = await Task.findOneAndUpdate(
      { _id: new Types.ObjectId(taskId), workspaceId: new Types.ObjectId(workspaceId) },
      { $push: { attachments: attachment }, $inc: { version: 1 } },
      { new: true }
    )
      .populate(POPULATE_TASK_FIELDS)
      .lean();

    if (!updated) {
      throw AppError.notFound('Task not found');
    }

    await activityService.record({
      workspaceId,
      projectId: updated.projectId,
      taskId: updated._id,
      actorId,
      action: 'task.attachment_added',
      entityType: 'task',
      entityId: updated._id,
      metadata: { key: updated.key, filename: file.originalname },
    });

    emitToWorkspace(workspaceId, 'task:updated', updated);
    return updated;
  },

  async remove(workspaceId: string, taskId: string, actorId: string) {
    const deleted = await Task.findOneAndDelete({
      _id: new Types.ObjectId(taskId),
      workspaceId: new Types.ObjectId(workspaceId),
    });

    if (!deleted) {
      throw AppError.notFound('Task not found');
    }

    await Promise.all([
      Comment.deleteMany({ taskId: deleted._id }),
      activityService.record({
        workspaceId,
        projectId: deleted.projectId,
        actorId,
        action: 'task.deleted',
        entityType: 'task',
        entityId: deleted._id,
        metadata: { key: deleted.key, title: deleted.title },
      }),
      cacheService.invalidatePrefix(`analytics:${workspaceId}`),
    ]);

    emitToWorkspace(workspaceId, 'task:deleted', {
      taskId: deleted._id.toString(),
      projectId: deleted.projectId.toString(),
    });
  },
};
