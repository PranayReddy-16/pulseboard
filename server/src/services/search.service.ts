import { Types } from 'mongoose';
import { Project } from '../models/Project';
import { Task } from '../models/Task';

export const searchService = {
  async globalSearch(
    workspaceId: string,
    query: string,
    filters: { status?: string; priority?: string; projectId?: string } = {}
  ) {
    const wsId = new Types.ObjectId(workspaceId);
    const trimmed = query.trim();

    const taskFilter: Record<string, unknown> = { workspaceId: wsId };
    if (filters.status) taskFilter.status = filters.status;
    if (filters.priority) taskFilter.priority = filters.priority;
    if (filters.projectId && Types.ObjectId.isValid(filters.projectId)) {
      taskFilter.projectId = new Types.ObjectId(filters.projectId);
    }

    let tasks: unknown[] = [];
    if (trimmed) {
      // Primary MongoDB text index search
      tasks = await Task.find(
        { ...taskFilter, $text: { $search: trimmed } },
        { score: { $meta: 'textScore' } }
      )
        .sort({ score: { $meta: 'textScore' }, updatedAt: -1 })
        .limit(25)
        .populate('assigneeIds', 'name email avatarColor')
        .lean();

      // Prefix/substring fallback for short keys like "ENG-" or partial tokens
      if (tasks.length === 0) {
        const safeRegex = new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        tasks = await Task.find({
          ...taskFilter,
          $or: [{ key: safeRegex }, { title: safeRegex }, { labels: safeRegex }],
        })
          .sort({ updatedAt: -1 })
          .limit(25)
          .populate('assigneeIds', 'name email avatarColor')
          .lean();
      }
    } else {
      tasks = await Task.find(taskFilter)
        .sort({ updatedAt: -1 })
        .limit(25)
        .populate('assigneeIds', 'name email avatarColor')
        .lean();
    }

    const projectRegex = trimmed
      ? new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
      : null;

    const projects = await Project.find({
      workspaceId: wsId,
      archived: false,
      ...(projectRegex ? { $or: [{ name: projectRegex }, { key: projectRegex }] } : {}),
    })
      .limit(10)
      .lean();

    return { tasks, projects };
  },
};
