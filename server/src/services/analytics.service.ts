import { Types } from 'mongoose';
import { Task, TASK_PRIORITIES, TASK_STATUSES } from '../models/Task';
import { cacheService } from './cache.service';

export interface WorkspaceAnalytics {
  summary: {
    totalTasks: number;
    completedTasks: number;
    overdueCount: number;
    completionRate: number;
  };
  byStatus: Array<{ status: string; count: number }>;
  byPriority: Array<{ priority: string; count: number }>;
  velocity: Array<{ date: string; completed: number }>;
  overdueTasks: Array<{
    _id: string;
    key: string;
    title: string;
    priority: string;
    dueDate: Date;
    projectId: string;
  }>;
}

export const analyticsService = {
  async getWorkspaceAnalytics(workspaceId: string, projectId?: string): Promise<WorkspaceAnalytics> {
    const cacheKey = `analytics:${workspaceId}:${projectId || 'all'}`;
    const cached = await cacheService.get<WorkspaceAnalytics>(cacheKey);
    if (cached) return cached;

    const now = new Date();
    const fourteenDaysAgo = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const matchStage: Record<string, unknown> = {
      workspaceId: new Types.ObjectId(workspaceId),
    };
    if (projectId && Types.ObjectId.isValid(projectId)) {
      matchStage.projectId = new Types.ObjectId(projectId);
    }

    const [result] = await Task.aggregate([
      { $match: matchStage },
      {
        $facet: {
          statusCounts: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          priorityCounts: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          overdue: [
            {
              $match: {
                status: { $ne: 'done' },
                dueDate: { $ne: null, $lt: now },
              },
            },
            { $sort: { dueDate: 1 } },
            {
              $project: {
                key: 1,
                title: 1,
                priority: 1,
                dueDate: 1,
                projectId: 1,
              },
            },
          ],
          velocity: [
            {
              $match: {
                status: 'done',
                completedAt: { $gte: fourteenDaysAgo },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: { format: '%Y-%m-%d', date: '$completedAt' },
                },
                completed: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          totals: [
            {
              $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                completedTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
                },
              },
            },
          ],
        },
      },
    ]);

    const statusMap = new Map<string, number>(
      (result?.statusCounts ?? []).map((r: { _id: string; count: number }) => [r._id, r.count])
    );
    const priorityMap = new Map<string, number>(
      (result?.priorityCounts ?? []).map((r: { _id: string; count: number }) => [r._id, r.count])
    );
    const velocityMap = new Map<string, number>(
      (result?.velocity ?? []).map((r: { _id: string; completed: number }) => [r._id, r.completed])
    );

    const velocity: Array<{ date: string; completed: number }> = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(fourteenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      const isoDate = d.toISOString().slice(0, 10);
      velocity.push({ date: isoDate, completed: velocityMap.get(isoDate) ?? 0 });
    }

    const totalTasks = result?.totals?.[0]?.totalTasks ?? 0;
    const completedTasks = result?.totals?.[0]?.completedTasks ?? 0;
    const overdueList = result?.overdue ?? [];

    const analytics: WorkspaceAnalytics = {
      summary: {
        totalTasks,
        completedTasks,
        overdueCount: overdueList.length,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      byStatus: TASK_STATUSES.map((status) => ({
        status,
        count: statusMap.get(status) ?? 0,
      })),
      byPriority: TASK_PRIORITIES.map((priority) => ({
        priority,
        count: priorityMap.get(priority) ?? 0,
      })),
      velocity,
      overdueTasks: overdueList.slice(0, 10),
    };

    await cacheService.set(cacheKey, analytics, 60);
    return analytics;
  },
};
