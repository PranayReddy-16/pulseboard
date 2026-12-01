import { Server as HttpServer } from 'http';
import { createAdapter } from '@socket.io/redis-adapter';
import { Types } from 'mongoose';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { getRedisClient } from '../config/redis';
import { WorkspaceMember } from '../models/WorkspaceMember';
import { verifyAccessToken } from '../utils/jwt';

let io: Server | null = null;

interface SocketUser {
  id: string;
  email: string;
  name: string;
}

const workspacePresence = new Map<string, Map<string, { id: string; name: string }>>();

export function getIO(): Server | null {
  return io;
}

export function emitToWorkspace(workspaceId: string, event: string, payload: unknown): void {
  if (!io) return;
  io.to(`workspace:${workspaceId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  if (!io) return;
  io.to(`user:${userId}`).emit(event, payload);
}

export async function initSocketServer(httpServer: HttpServer): Promise<Server> {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL.split(',').map((u) => u.trim()),
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  const redis = getRedisClient();
  if (redis) {
    try {
      const pubClient = redis.duplicate();
      const subClient = redis.duplicate();
      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.io Redis adapter attached for horizontal scaling');
    } catch (err) {
      logger.warn(
        { err: err instanceof Error ? err.message : String(err) },
        'Failed to attach Socket.io Redis adapter; running single-node'
      );
    }
  }

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const payload = verifyAccessToken(token);
      (socket.data as { user: SocketUser }).user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
      };
      next();
    } catch {
      next(new Error('Invalid or expired socket token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = (socket.data as { user: SocketUser }).user;
    socket.join(`user:${user.id}`);
    const joinedWorkspaces = new Set<string>();

    socket.on('workspace:join', async (workspaceId: string) => {
      if (!workspaceId || !Types.ObjectId.isValid(workspaceId)) return;

      const member = await WorkspaceMember.findOne({
        workspaceId: new Types.ObjectId(workspaceId),
        userId: new Types.ObjectId(user.id),
      }).lean();

      if (!member) {
        socket.emit('socket:error', { message: 'Access denied to workspace room' });
        return;
      }

      const room = `workspace:${workspaceId}`;
      await socket.join(room);
      joinedWorkspaces.add(workspaceId);

      if (!workspacePresence.has(workspaceId)) {
        workspacePresence.set(workspaceId, new Map());
      }
      workspacePresence.get(workspaceId)!.set(user.id, { id: user.id, name: user.name });

      io?.to(room).emit('presence:update', {
        workspaceId,
        onlineUsers: Array.from(workspacePresence.get(workspaceId)!.values()),
      });
    });

    socket.on('workspace:leave', async (workspaceId: string) => {
      if (!workspaceId) return;
      await socket.leave(`workspace:${workspaceId}`);
      joinedWorkspaces.delete(workspaceId);
      const map = workspacePresence.get(workspaceId);
      if (map) {
        map.delete(user.id);
        io?.to(`workspace:${workspaceId}`).emit('presence:update', {
          workspaceId,
          onlineUsers: Array.from(map.values()),
        });
      }
    });

    socket.on('disconnect', () => {
      for (const workspaceId of joinedWorkspaces) {
        const map = workspacePresence.get(workspaceId);
        if (map) {
          map.delete(user.id);
          io?.to(`workspace:${workspaceId}`).emit('presence:update', {
            workspaceId,
            onlineUsers: Array.from(map.values()),
          });
        }
      }
    });
  });

  return io;
}
