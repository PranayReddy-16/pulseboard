import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { logger } from '../config/logger';
import { ActivityLog } from '../models/ActivityLog';
import { Comment } from '../models/Comment';
import { Notification } from '../models/Notification';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { User } from '../models/User';
import { Workspace } from '../models/Workspace';
import { WorkspaceMember } from '../models/WorkspaceMember';

export async function seedDatabase() {
  await Promise.all([
    User.deleteMany({}),
    Workspace.deleteMany({}),
    WorkspaceMember.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Comment.deleteMany({}),
    Notification.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  const demoPass = await bcrypt.hash('DemoPass123!', 10);

  const [alice, bob, carol, dave] = await User.create([
    {
      name: 'Alice Chen (Demo Owner)',
      email: 'demo@pulseboard.dev',
      passwordHash: demoPass,
      avatarColor: '#6366f1',
      isEmailVerified: true,
    },
    {
      name: 'Bob Martinez',
      email: 'bob@pulseboard.dev',
      passwordHash: demoPass,
      avatarColor: '#14b8a6',
      isEmailVerified: true,
    },
    {
      name: 'Carol Vance',
      email: 'carol@pulseboard.dev',
      passwordHash: demoPass,
      avatarColor: '#ec4899',
      isEmailVerified: true,
    },
    {
      name: 'Dave Patel',
      email: 'dave@pulseboard.dev',
      passwordHash: demoPass,
      avatarColor: '#f59e0b',
      isEmailVerified: true,
    },
  ]);

  const workspace = await Workspace.create({
    name: 'Acme Engineering',
    slug: 'acme-engineering',
    ownerId: alice._id,
    plan: 'pro',
    subscriptionStatus: 'active_demo',
  });

  await WorkspaceMember.create([
    { workspaceId: workspace._id, userId: alice._id, role: 'owner' },
    { workspaceId: workspace._id, userId: bob._id, role: 'admin' },
    { workspaceId: workspace._id, userId: carol._id, role: 'member' },
    { workspaceId: workspace._id, userId: dave._id, role: 'viewer' },
  ]);

  const [coreProject, growthProject] = await Project.create([
    {
      workspaceId: workspace._id,
      name: 'Core Platform v2',
      key: 'CORE',
      description: 'Real-time sync engine, RBAC permissions, and API performance',
      color: '#6366f1',
      taskSequence: 8,
      createdBy: alice._id,
    },
    {
      workspaceId: workspace._id,
      name: 'Customer Portal',
      key: 'PORT',
      description: 'Self-serve onboarding, Stripe billing, and analytics dashboard',
      color: '#14b8a6',
      taskSequence: 4,
      createdBy: bob._id,
    },
  ]);

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const tasks = await Task.create([
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-1',
      title: 'Implement refresh token reuse detection',
      description: 'Revoke entire token family when a rotated refresh cookie is replayed.',
      status: 'done',
      priority: 'urgent',
      position: 1000,
      assigneeIds: [alice._id],
      labels: ['security', 'auth'],
      createdBy: alice._id,
      completedAt: new Date(now - 4 * dayMs),
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-2',
      title: 'Attach Socket.io Redis pub/sub adapter',
      description: 'Scale WebSocket rooms horizontally across multiple API pods.',
      status: 'done',
      priority: 'high',
      position: 2000,
      assigneeIds: [bob._id],
      labels: ['realtime', 'infra'],
      createdBy: alice._id,
      completedAt: new Date(now - 2 * dayMs),
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-3',
      title: 'Add optimistic concurrency version guard on drag-and-drop',
      description: 'Prevent silent overwrite when two teammates reorder the same column simultaneously.',
      status: 'in_review',
      priority: 'high',
      position: 1000,
      assigneeIds: [alice._id, carol._id],
      labels: ['kanban', 'concurrency'],
      dueDate: new Date(now + 2 * dayMs),
      createdBy: bob._id,
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-4',
      title: 'Configure BullMQ worker for email notifications',
      description: 'Offload invite, verification, and task assignment emails to Redis-backed queues.',
      status: 'in_progress',
      priority: 'medium',
      position: 1000,
      assigneeIds: [bob._id],
      labels: ['backend', 'queues'],
      dueDate: new Date(now - 1 * dayMs), // Overdue sample
      createdBy: alice._id,
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-5',
      title: 'Optimize MongoDB aggregation pipeline for velocity charts',
      description: 'Use $facet to compute status counts, overdue list, and 14-day velocity in one round-trip.',
      status: 'in_progress',
      priority: 'high',
      position: 2000,
      assigneeIds: [carol._id],
      labels: ['mongodb', 'analytics'],
      dueDate: new Date(now + 4 * dayMs),
      createdBy: alice._id,
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-6',
      title: 'Keyboard navigation & ARIA labels for Kanban board',
      description: 'Ensure dnd-kit KeyboardSensor and focus rings meet WCAG 2.1 AA.',
      status: 'todo',
      priority: 'medium',
      position: 1000,
      assigneeIds: [carol._id],
      labels: ['a11y', 'frontend'],
      dueDate: new Date(now + 5 * dayMs),
      createdBy: carol._id,
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-7',
      title: 'Rate-limit password reset and login endpoints',
      description: 'Protect auth routes against credential stuffing with sliding window limits.',
      status: 'todo',
      priority: 'urgent',
      position: 2000,
      assigneeIds: [alice._id],
      labels: ['security'],
      dueDate: new Date(now - 2 * dayMs), // Overdue sample
      createdBy: alice._id,
    },
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      key: 'CORE-8',
      title: 'Draft OpenAPI 3.0 spec & Swagger UI documentation',
      description: 'Document auth, workspace RBAC, tasks, and webhook endpoints.',
      status: 'backlog',
      priority: 'low',
      position: 1000,
      assigneeIds: [],
      labels: ['docs'],
      createdBy: bob._id,
    },
    {
      workspaceId: workspace._id,
      projectId: growthProject._id,
      key: 'PORT-1',
      title: 'Stripe Checkout & webhook signature verification',
      description: 'Support Free -> Pro workspace upgrades with idempotent webhook sync.',
      status: 'done',
      priority: 'high',
      position: 1000,
      assigneeIds: [alice._id],
      labels: ['billing', 'stripe'],
      createdBy: alice._id,
      completedAt: new Date(now - 1 * dayMs),
    },
    {
      workspaceId: workspace._id,
      projectId: growthProject._id,
      key: 'PORT-2',
      title: 'Global Command+K search modal with text index ranking',
      description: 'Search across tasks and projects instantly from anywhere in the app.',
      status: 'in_progress',
      priority: 'medium',
      position: 1000,
      assigneeIds: [carol._id],
      labels: ['search', 'ux'],
      createdBy: bob._id,
    },
  ]);

  await Comment.create([
    {
      workspaceId: workspace._id,
      taskId: tasks[2]._id,
      authorId: bob._id,
      body: 'Tested simultaneous moves from two browser tabs — 409 Conflict triggers clean state reconciliation.',
    },
    {
      workspaceId: workspace._id,
      taskId: tasks[2]._id,
      authorId: alice._id,
      body: 'Awesome! Let us also add a subtle toast notification when a conflict occurs.',
    },
  ]);

  await Notification.create([
    {
      workspaceId: workspace._id,
      userId: alice._id,
      type: 'task_comment',
      title: 'New comment on CORE-3',
      message: 'Bob Martinez commented on optimistic concurrency guard.',
      link: `/board/${coreProject._id.toString()}`,
    },
  ]);

  await ActivityLog.create([
    {
      workspaceId: workspace._id,
      projectId: coreProject._id,
      taskId: tasks[2]._id,
      actorId: bob._id,
      action: 'task.moved',
      entityType: 'task',
      entityId: tasks[2]._id,
      metadata: { key: 'CORE-3', fromStatus: 'in_progress', toStatus: 'in_review' },
    },
    {
      workspaceId: workspace._id,
      projectId: growthProject._id,
      taskId: tasks[8]._id,
      actorId: alice._id,
      action: 'task.moved',
      entityType: 'task',
      entityId: tasks[8]._id,
      metadata: { key: 'PORT-1', fromStatus: 'in_review', toStatus: 'done' },
    },
  ]);

  await Task.syncIndexes();
  logger.info('Database seeded! Demo account: demo@pulseboard.dev / DemoPass123!');
}

if (require.main === module) {
  connectDatabase()
    .then(() => seedDatabase())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
