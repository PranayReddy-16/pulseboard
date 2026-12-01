# PulseBoard Architecture & Interview Prep Notes

## Layered Backend Flow
`routes/` (Express Router + Swagger JSDoc)
→ `middlewares/` (`requireAuth`, `requireWorkspaceRole`, `validate(Zod)`, `rateLimit`, `upload`)
→ `controllers/` (HTTP request/response translation + httpOnly cookies)
→ `services/` (Business logic, Mongoose queries/aggregations, Redis cache, Socket.io emits, BullMQ dispatch)
→ `models/` (Mongoose schemas + compound/text/TTL indexes)

## Key Indexes
- `Task`: `{ projectId: 1, status: 1, position: 1 }` (Kanban column sort), `{ workspaceId: 1, key: 1 }` (unique), `{ workspaceId: 1, dueDate: 1 }` (overdue queries), weighted `$text` index on `{ key, title, labels, description }`.
- `RefreshToken` & `WorkspaceInvite`: TTL index on `{ expiresAt: 1 }` (`expireAfterSeconds: 0`) so expired tokens self-clean in MongoDB.
- `ActivityLog` & `Comment`: `{ workspaceId: 1, createdAt: -1, _id: -1 }` and `{ taskId: 1, createdAt: -1, _id: -1 }` for deterministic cursor pagination.
