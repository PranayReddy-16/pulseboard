import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { env } from '../config/env';
import { RefreshToken } from '../models/RefreshToken';
import { IUser, User } from '../models/User';
import { Workspace } from '../models/Workspace';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { AppError } from '../utils/AppError';
import { generateRandomToken, hashToken } from '../utils/crypto';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { enqueueEmail } from './email.service';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface SanitizedUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  isEmailVerified: boolean;
}

function sanitizeUser(user: IUser): SanitizedUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatarColor: user.avatarColor,
    isEmailVerified: user.isEmailVerified,
  };
}

function slugifyWorkspace(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const suffix = generateRandomToken(3);
  return `${base || 'workspace'}-${suffix}`;
}

async function issueTokenPair(user: IUser, familyId?: string, userAgent = ''): Promise<AuthTokens> {
  const famId = familyId ?? generateRandomToken(12);
  const jti = generateRandomToken(12);

  const accessToken = signAccessToken({
    sub: user._id.toString(),
    email: user.email,
    name: user.name,
  });

  const refreshToken = signRefreshToken({
    sub: user._id.toString(),
    familyId: famId,
    jti,
  });

  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    familyId: famId,
    expiresAt,
    userAgent,
  });

  return { accessToken, refreshToken };
}

export const authService = {
  async register(
    input: { name: string; email: string; password: string },
    userAgent = ''
  ) {
    const existing = await User.findOne({ email: input.email });
    if (existing) {
      throw AppError.conflict('An account with this email already exists', undefined, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const verificationToken = generateRandomToken(24);

    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash,
      isEmailVerified: false,
      emailVerificationTokenHash: hashToken(verificationToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const workspace = await Workspace.create({
      name: `${input.name.split(' ')[0]}'s Workspace`,
      slug: slugifyWorkspace(input.name),
      ownerId: user._id,
      plan: 'free',
    });

    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: user._id,
      role: 'owner',
    });

    const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${verificationToken}`;
    await enqueueEmail({
      to: user.email,
      subject: 'Verify your PulseBoard email',
      text: `Welcome to PulseBoard! Verify your email here: ${verifyUrl}`,
      html: `<p>Welcome to <strong>PulseBoard</strong>!</p><p><a href="${verifyUrl}">Verify your email address</a></p>`,
    });

    const tokens = await issueTokenPair(user, undefined, userAgent);

    return {
      user: sanitizeUser(user),
      tokens,
      defaultWorkspaceId: workspace._id.toString(),
      ...(env.NODE_ENV !== 'production' ? { verificationToken } : {}),
    };
  },

  async login(input: { email: string; password: string }, userAgent = '') {
    const user = await User.findOne({ email: input.email }).select('+passwordHash');
    if (!user) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const match = await bcrypt.compare(input.password, user.passwordHash);
    if (!match) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const tokens = await issueTokenPair(user, undefined, userAgent);
    return {
      user: sanitizeUser(user),
      tokens,
    };
  },

  async refresh(rawRefreshToken: string, userAgent = '') {
    if (!rawRefreshToken) {
      throw AppError.unauthorized('Refresh token missing', 'REFRESH_MISSING');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw AppError.unauthorized('Invalid or expired refresh token', 'REFRESH_INVALID');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await RefreshToken.findOne({ tokenHash });

    if (!stored) {
      // Possible token reuse after revocation/expiry — invalidate whole family
      await RefreshToken.updateMany(
        { familyId: decoded.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      throw AppError.unauthorized('Refresh token unrecognized or reused', 'REFRESH_REUSE_DETECTED');
    }

    if (stored.revokedAt) {
      // Token reuse detected: revoke the entire family immediately
      await RefreshToken.updateMany(
        { familyId: stored.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      throw AppError.unauthorized('Refresh token reuse detected; session revoked', 'REFRESH_REUSE_DETECTED');
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw AppError.unauthorized('Refresh token expired', 'REFRESH_EXPIRED');
    }

    const user = await User.findById(stored.userId);
    if (!user) {
      throw AppError.unauthorized('User account no longer exists');
    }

    const nextTokens = await issueTokenPair(user, stored.familyId, userAgent);
    stored.revokedAt = new Date();
    stored.replacedByTokenHash = hashToken(nextTokens.refreshToken);
    await stored.save();

    return {
      user: sanitizeUser(user),
      tokens: nextTokens,
    };
  },

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await RefreshToken.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  },

  async getMe(userId: string) {
    const user = await User.findById(new Types.ObjectId(userId));
    if (!user) {
      throw AppError.notFound('User not found');
    }
    return sanitizeUser(user);
  },

  async verifyEmail(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationTokenHash +emailVerificationExpires');

    if (!user) {
      throw AppError.badRequest('Verification link is invalid or has expired');
    }

    user.isEmailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    await user.save();

    return sanitizeUser(user);
  },

  async forgotPassword(email: string) {
    const user = await User.findOne({ email });
    if (!user) {
      // Return uniformly so we don't leak account existence
      return { sent: true };
    }

    const resetToken = generateRandomToken(24);
    user.passwordResetTokenHash = hashToken(resetToken);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1h
    await user.save();

    const resetUrl = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;
    await enqueueEmail({
      to: user.email,
      subject: 'Reset your PulseBoard password',
      text: `Reset your password within 1 hour: ${resetUrl}`,
      html: `<p>Click below to reset your password (valid for 1 hour):</p><p><a href="${resetUrl}">Reset Password</a></p>`,
    });

    return {
      sent: true,
      ...(env.NODE_ENV !== 'production' ? { resetToken } : {}),
    };
  },

  async resetPassword(rawToken: string, newPassword: string) {
    const tokenHash = hashToken(rawToken);
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      throw AppError.badRequest('Password reset link is invalid or has expired');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordResetTokenHash = null;
    user.passwordResetExpires = null;
    await user.save();

    // Revoke all active refresh sessions after password reset
    await RefreshToken.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    return { reset: true };
  },
};
