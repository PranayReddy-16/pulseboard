import { Types } from 'mongoose';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { Workspace } from '../models/Workspace';
import { AppError } from '../utils/AppError';
import { activityService } from './activity.service';
import { cacheService } from './cache.service';
import { PLAN_LIMITS } from './workspace.service';

export const projectService = {
  async list(workspaceId: string) {
    return Project.find({ workspaceId: new Types.ObjectId(workspaceId), archived: false })
      .sort({ createdAt: 1 })
      .lean();
  },

  async create(
    workspaceId: string,
    actorId: string,
    input: { name: string; key: string; description?: string; color?: string }
  ) {
    const workspace = await Workspace.findById(new Types.ObjectId(workspaceId));
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    const activeCount = await Project.countDocuments({
      workspaceId: workspace._id,
      archived: false,
    });
    if (activeCount >= PLAN_LIMITS[workspace.plan].maxProjects) {
      throw AppError.forbidden(
        `Free plan supports up to ${PLAN_LIMITS.free.maxProjects} active projects. Upgrade to Pro for unlimited projects.`,
        'PLAN_LIMIT_REACHED'
      );
    }

    const existing = await Project.findOne({ workspaceId: workspace._id, key: input.key });
    if (existing) {
      throw AppError.conflict(`Project key "${input.key}" is already in use in this workspace`);
    }

    const project = await Project.create({
      workspaceId: workspace._id,
      name: input.name,
      key: input.key,
      description: input.description ?? '',
      color: input.color ?? '#6366f1',
      createdBy: new Types.ObjectId(actorId),
    });

    await activityService.record({
      workspaceId,
      projectId: project._id,
      actorId,
      action: 'project.created',
      entityType: 'project',
      entityId: project._id,
      metadata: { name: project.name, key: project.key },
    });

    return project;
  },

  async update(
    workspaceId: string,
    projectId: string,
    actorId: string,
    input: { name?: string; description?: string; color?: string; archived?: boolean }
  ) {
    const project = await Project.findOneAndUpdate(
      { _id: new Types.ObjectId(projectId), workspaceId: new Types.ObjectId(workspaceId) },
      { $set: input },
      { new: true }
    );

    if (!project) {
      throw AppError.notFound('Project not found');
    }

    await activityService.record({
      workspaceId,
      projectId: project._id,
      actorId,
      action: 'project.updated',
      entityType: 'project',
      entityId: project._id,
      metadata: input,
    });

    return project;
  },

  async remove(workspaceId: string, projectId: string, actorId: string) {
    const project = await Project.findOneAndDelete({
      _id: new Types.ObjectId(projectId),
      workspaceId: new Types.ObjectId(workspaceId),
    });
    if (!project) {
      throw AppError.notFound('Project not found');
    }

    await Task.deleteMany({ projectId: project._id });
    await cacheService.invalidatePrefix(`analytics:${workspaceId}`);

    await activityService.record({
      workspaceId,
      actorId,
      action: 'project.deleted',
      entityType: 'project',
      entityId: project._id,
      metadata: { name: project.name, key: project.key },
    });
  },
};
