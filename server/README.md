# PulseBoard API (`server`)

TypeScript + Express + Mongoose + Socket.io + BullMQ backend for PulseBoard.

## Architecture
```text
src/
├── config/       # Env validation (Zod), Pino logger, MongoDB, Redis, Swagger spec
├── models/       # Mongoose schemas & compound/text/TTL indexes
├── validators/   # Zod request validation schemas
├── middlewares/  # Auth JWT, Workspace RBAC, Zod validator, rate limiter, Multer, error handler
├── services/     # Business logic, MongoDB aggregations, Redis cache, BullMQ enqueue, Socket emits
├── controllers/  # Thin HTTP controllers & httpOnly refresh cookie management
├── routes/       # Express v1 route definitions with OpenAPI JSDoc annotations
├── jobs/         # BullMQ queues & email worker
├── sockets/      # Authenticated Socket.io server + workspace rooms + presence + Redis adapter
├── scripts/      # Database seed script (demo@pulseboard.dev)
└── utils/        # AppError, asyncHandler, JWT helpers, cursor pagination, SHA-256 helpers
```

## Key API Endpoints (`/api/v1`)

| Group | Method & Path | Description |
| --- | --- | --- |
| **Health** | `GET /health` | Service, MongoDB, and Redis status |
| **Auth** | `POST /auth/register`, `POST /auth/login` | Register/login, issue access JWT + `httpOnly` refresh cookie |
| **Auth** | `POST /auth/refresh`, `POST /auth/logout` | Refresh token rotation with reuse detection & logout |
| **Auth** | `POST /auth/verify-email`, `POST /auth/forgot-password`, `POST /auth/reset-password` | Email verification & password reset |
| **Workspaces** | `GET /workspaces`, `POST /workspaces`, `GET /workspaces/:workspaceId` | List, create, and inspect workspaces |
| **Members** | `POST /workspaces/:workspaceId/invites`, `POST /workspaces/invites/accept` | Email-link invites & acceptance |
| **Members** | `PATCH /workspaces/:workspaceId/members/:memberId`, `DELETE .../members/:memberId` | Role updates & removal |
| **Projects** | `GET/POST /workspaces/:workspaceId/projects`, `PATCH/DELETE .../projects/:projectId` | Project CRUD & plan limit enforcement |
| **Tasks** | `GET/POST /workspaces/:workspaceId/tasks`, `PATCH .../tasks/:taskId` | Task CRUD, cursor pagination & optimistic `expectedVersion` |
| **Tasks** | `PATCH /workspaces/:workspaceId/tasks/:taskId/move` | Drag-and-drop status/position update with conflict guard |
| **Tasks** | `POST /workspaces/:workspaceId/tasks/:taskId/attachments` | File upload via Multer |
| **Comments** | `GET/POST /workspaces/:workspaceId/tasks/:taskId/comments` | Cursor-paginated comments + notifications |
| **Analytics** | `GET /workspaces/:workspaceId/analytics` | MongoDB `$facet` aggregation pipeline (cached in Redis) |
| **Search** | `GET /workspaces/:workspaceId/search` | MongoDB weighted `$text` search across tasks & projects |
| **Activity** | `GET /workspaces/:workspaceId/activity` | Cursor-paginated workspace audit trail |
| **Billing** | `GET/POST /workspaces/:workspaceId/billing/checkout`, `POST /billing/webhook` | Stripe Checkout & signed webhook sync |

Interactive Swagger documentation is served at **`/api/docs`** (and raw JSON at **`/api/docs.json`**).

## Commands
```bash
npm run dev    # Start API with tsx watch
npm run build  # Compile TypeScript to dist/
npm start      # Run compiled dist/server.js
npm run seed   # Seed demo workspace, projects, tasks & demo@pulseboard.dev
npm run lint   # Run ESLint
npm test       # Run Jest + Supertest integration suite (uses mongodb-memory-server)
```
