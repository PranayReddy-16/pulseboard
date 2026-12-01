import { Types } from 'mongoose';

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ParsedCursor {
  createdAt: Date;
  id: Types.ObjectId;
}

/**
 * Encodes (createdAt, _id) as a base64url cursor so pagination remains
 * deterministic even when multiple documents share the exact same timestamp.
 */
export function encodeCursor(createdAt: Date | string, id: Types.ObjectId | string): string {
  const payload = JSON.stringify({
    t: new Date(createdAt).toISOString(),
    id: id.toString(),
  });
  return Buffer.from(payload, 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string): ParsedCursor | null {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as { t?: string; id?: string };
    if (!parsed.t || !parsed.id || !Types.ObjectId.isValid(parsed.id)) {
      return null;
    }
    const createdAt = new Date(parsed.t);
    if (Number.isNaN(createdAt.getTime())) {
      return null;
    }
    return { createdAt, id: new Types.ObjectId(parsed.id) };
  } catch {
    return null;
  }
}

export function buildCursorFilter(cursor?: string): Record<string, unknown> {
  if (!cursor) return {};
  const parsed = decodeCursor(cursor);
  if (!parsed) return {};
  return {
    $or: [
      { createdAt: { $lt: parsed.createdAt } },
      { createdAt: parsed.createdAt, _id: { $lt: parsed.id } },
    ],
  };
}

export function formatCursorPage<T extends { _id: Types.ObjectId | string; createdAt: Date }>(
  docs: T[],
  limit: number
): CursorPage<T> {
  const hasMore = docs.length > limit;
  const items = hasMore ? docs.slice(0, limit) : docs;
  const last = items[items.length - 1];
  const nextCursor = hasMore && last ? encodeCursor(last.createdAt, last._id) : null;
  return { items, nextCursor, hasMore };
}
