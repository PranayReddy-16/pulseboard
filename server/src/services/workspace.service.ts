import { Types } from 'mongoose';
import { env } from '../config/env';
import { User } from '../models/User';
import { Workspace } from '../models/Workspace';
import { WorkspaceInvite } from '../models/WorkspaceInvite';
import { ROLE_HIERARCHY, WorkspaceMember, WorkspaceRole } from '../models/WorkspaceMember';
import { AppError } from '../utils/AppError';
import { generateRandomToken, hashToken } from '../utils/crypto';
import { activityService } from './activity.service';
import { enqueueEmail } from './email.service';
import { notificationService } from './notification.service';

export const PLAN_LIMITS = {
  free: {
    maxProjects: 3,
    maxMembers: 5,
  },
  pro: {
    maxProjects: Infinity,
    maxMembers: Infinity,
  },
};

export const workspaceService = {
  async listForUser(userId: string) {
    const memberships = await WorkspaceMember.find({ userId: new Types.ObjectId(userId) })
      .populate('workspaceId')
      .lean();

    return memberships
      .filter((m) => m.workspaceId)
      .map((m) => ({
        workspace: m.workspaceId,
        role: m.role,
        joinedAt: m.joinedAt,
      }));
  },

  async create(userId: string, name: string) {
    const slugBase = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    const slug = `${slugBase || 'workspace'}-${generateRandomToken(3)}`;

    const workspace = await Workspace.create({
      name,
      slug,
      ownerId: new Types.ObjectId(userId),
      plan: 'free',
    });

    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: new Types.ObjectId(userId),
      role: 'owner',
    });

    await activityService.record({
      workspaceId: workspace._id,
      actorId: userId,
      action: 'workspace.created',
      entityType: 'workspace',
      entityId: workspace._id,
      metadata: { name },
    });

    return { workspace, role: 'owner' as WorkspaceRole };
  },

  async getDetails(workspaceId: string, role: WorkspaceRole) {
    const workspace = await Workspace.findById(new Types.ObjectId(workspaceId)).lean();
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    const members = await WorkspaceMember.find({ workspaceId: workspace._id })
      .populate('userId', 'name email avatarColor isEmailVerified')
      .sort({ joinedAt: 1 })
      .lean();

    const invites = await WorkspaceInvite.find({
      workspaceId: workspace._id,
      acceptedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .select('email role expiresAt createdAt')
      .lean();

    return {
      workspace,
      currentRole: role,
      members,
      pendingInvites: invites,
    };
  },

  async inviteMember(
    workspaceId: string,
    actorId: string,
    email: string,
    role: Exclude<WorkspaceRole, 'owner'>
  ) {
    const workspace = await Workspace.findById(new Types.ObjectId(workspaceId));
    if (!workspace) {
      throw AppError.notFound('Workspace not found');
    }

    const memberCount = await WorkspaceMember.countDocuments({ workspaceId: workspace._id });
    if (memberCount >= PLAN_LIMITS[workspace.plan].maxMembers) {
      throw AppError.forbidden(
        `Free plan supports up to ${PLAN_LIMITS.free.maxMembers} members. Upgrade to Pro for unlimited members.`,
        'PLAN_LIMIT_REACHED'
      );
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const alreadyMember = await WorkspaceMember.findOne({
        workspaceId: workspace._id,
        userId: existingUser._id,
      });
      if (alreadyMember) {
        throw AppError.conflict('User is already a member of this workspace');
      }
    }

    const rawToken = generateRandomToken(24);
    const invite = await WorkspaceInvite.create({
      workspaceId: workspace._id,
      email,
      role,
      tokenHash: hashToken(rawToken),
      invitedBy: new Types.ObjectId(actorId),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const inviteUrl = `${env.CLIENT_URL}/accept-invite?token=${rawToken}`;
    await enqueueEmail({
      to: email,
      subject: `You are invited to ${workspace.name} on PulseBoard`,
      text: `Join ${workspace.name} as ${role}: ${inviteUrl}`,
      html: `<p>You have been invited to join <strong>${workspace.name}</strong> as <strong>${role}</strong>.</p><p><a href="${inviteUrl}">Accept Invitation</a></p>`,
    });

    if (existingUser) {
      await notificationService.notify({
        workspaceId: workspace._id,
        userId: existingUser._id,
        type: 'workspace_invite',
        title: `Invited to ${workspace.name}`,
        message: `You were invited as ${role}`,
        link: `/accept-invite?token=${rawToken}`,
      });
    }

    await activityService.record({
      workspaceId: workspace._id,
      actorId,
      action: 'member.invited',
      entityType: 'member',
      entityId: invite._id,
      metadata: { email, role },
    });

    return {
      inviteId: invite._id.toString(),
      email: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt,
      ...(env.NODE_ENV !== 'production' ? { inviteToken: rawToken } : {}),
    };
  },

  async acceptInvite(userId: string, rawToken: string) {
    const tokenHash = hashToken(rawToken);
    const invite = await WorkspaceInvite.findOne({
      tokenHash,
      acceptedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!invite) {
      throw AppError.badRequest('Invitation link is invalid or has expired');
    }

    const user = await User.findById(new Types.ObjectId(userId));
    if (!user) {
      throw AppError.unauthorized();
    }

    if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
      throw AppError.forbidden(
        `This invitation was sent to ${invite.email}. Please sign in with that email.`
      );
    }

    const existing = await WorkspaceMember.findOne({
      workspaceId: invite.workspaceId,
      userId: user._id,
    });

    if (!existing) {
      await WorkspaceMember.create({
        workspaceId: invite.workspaceId,
        userId: user._id,
        role: invite.role,
      });
    }

    invite.acceptedAt = new Date();
    await invite.save();

    await activityService.record({
      workspaceId: invite.workspaceId,
      actorId: user._id,
      action: 'member.joined',
      entityType: 'member',
      entityId: user._id,
      metadata: { role: invite.role },
    });

    return { workspaceId: invite.workspaceId.toString(), role: invite.role };
  },

  async updateMemberRole(
    workspaceId: string,
    actorId: string,
    actorRole: WorkspaceRole,
    memberId: string,
    nextRole: Exclude<WorkspaceRole, 'owner'>
  ) {
    const target = await WorkspaceMember.findOne({
      _id: new Types.ObjectId(memberId),
      workspaceId: new Types.ObjectId(workspaceId),
    });

    if (!target) {
      throw AppError.notFound('Member not found');
    }

    if (target.role === 'owner') {
      throw AppError.forbidden('Workspace owner role cannot be reassigned here');
    }

    if (ROLE_HIERARCHY[actorRole] <= ROLE_HIERARCHY[target.role] && actorRole !== 'owner') {
      throw AppError.forbidden('You cannot modify a member with equal or higher role');
    }

    target.role = nextRole;
    await target.save();

    await activityService.record({
      workspaceId,
      actorId,
      action: 'member.role_updated',
      entityType: 'member',
      entityId: target.userId,
      metadata: { role: nextRole },
    });

    return target;
  },

  async removeMember(
    workspaceId: string,
    actorId: string,
    actorRole: WorkspaceRole,
    memberId: string
  ) {
    const target = await WorkspaceMember.findOne({
      _id: new Types.ObjectId(memberId),
      workspaceId: new Types.ObjectId(workspaceId),
    });

    if (!target) {
      throw AppError.notFound('Member not found');
    }

    if (target.role === 'owner') {
      throw AppError.forbidden('Cannot remove the workspace owner');
    }

    if (ROLE_HIERARCHY[actorRole] <= ROLE_HIERARCHY[target.role] && actorRole !== 'owner') {
      throw AppError.forbidden('You cannot remove a member with equal or higher role');
    }

    await target.deleteOne();

    await activityService.record({
      workspaceId,
      actorId,
      action: 'member.removed',
      entityType: 'member',
      entityId: target.userId,
    });
  },
};
