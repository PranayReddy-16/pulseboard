# PulseBoard — Real-Time Collaborative Project Management SaaS

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933.svg)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248.svg)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-7.4-DC382D.svg)](https://redis.io/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.8-010101.svg)](https://socket.io/)

PulseBoard is a multi-tenant, real-time collaborative project management SaaS (a mini Linear/Trello) built to demonstrate production backend and frontend engineering: **multi-user RBAC, JWT refresh token rotation with reuse detection, real-time Kanban drag-and-drop with optimistic concurrency control, cursor-based pagination, MongoDB aggregation analytics, Redis pub/sub scaling, BullMQ queues, and Stripe billing.**

> **Demo Account:** Click **"Try Live Demo Account (No Sign-Up)"** on `/login` or sign in with `demo@pulseboard.dev` / `DemoPass123!` after running `npm run seed`.

---

## Architecture

```mermaid
flowchart LR
  Client["React + TypeScript SPA<br/>(TanStack Query, Zustand, dnd-kit)"] -->|HTTPS REST + httpOnly Cookie| API["Express API<br/>(Routes → Controllers → Services → Models)"]
  Client <-->|WebSocket + JWT Handshake| Socket["Socket.io Gateway<br/>(Workspace Rooms + Presence)"]
  API --> Mongo[("MongoDB<br/>(Schemas, Text & Compound Indexes,<br/>$facet Aggregation Pipelines)")]
  API --> Redis[("Redis<br/>(Analytics Cache, BullMQ Queues,<br/>Socket.io Redis Adapter)")]
  Socket <--> Redis
  Redis --> Worker["BullMQ Worker<br/>(Verification, Invites, Task Emails)"]
  API --> Stripe["Stripe Billing<br/>(Checkout & Signed Webhooks)"]
```

---

## Core Features

### Auth & Security
- **JWT Access + `httpOnly` Refresh Cookies**: Short-lived access tokens (`15m`, held in memory via Zustand) paired with `httpOnly`, `SameSite` refresh cookies (`7d`) scoped to `/api/v1/auth`.
- **Refresh Token Rotation & Reuse Detection**: Every refresh session tracks a `familyId`. Replaying a previously rotated token immediately revokes the entire token family.
- **Email Verification & Password Reset**: SHA-256 hashed single-use tokens with MongoDB TTL expiration dispatched asynchronously via BullMQ.
- **Workspace RBAC**: `Owner`, `Admin`, `Member`, and `Viewer` permissions enforced by middleware (`requireWorkspaceRole`) and reflected in UI controls.
- **API Hardening**: `Helmet`, strict origin-checked `CORS`, `express-rate-limit` (stricter limits on `/auth/*`), `Zod` schema validation, and `Multer` MIME/size upload checks.

### Product Capabilities
- **Multi-Tenant Workspaces & Team Invites**: Create/switch workspaces, invite teammates via expiring email links, and update or remove member roles.
- **Kanban Boards (`@dnd-kit`)**: Drag-and-drop cards across 5 columns (`Backlog`, `To Do`, `In Progress`, `In Review`, `Done`) with optimistic updates, keyboard accessibility (`KeyboardSensor`), and rollback on conflict or error.
- **Task Details & Collaboration**: Sequential project keys (`CORE-1`), assignees, priority badges, labels, due dates, threaded comments, and file attachments.
- **Real-Time Live Sync (`Socket.io`)**: Instant card moves, task updates, comment pushes, live notifications, and workspace online presence indicators.
- **Notifications & Audit Trail**: In-app notification bell with unread counter + cursor-paginated workspace activity log.
- **Global Search (`Ctrl+K` / `Cmd+K`)**: MongoDB weighted `$text` index search across tasks and projects with status and priority filters.
- **Analytics Dashboard**: MongoDB `$facet` aggregation pipeline computing tasks per status, overdue task alerts, completion rate, and 14-day velocity (`Recharts`).
- **Stripe Billing (`Free` / `Pro`)**: Checkout sessions, webhook signature verification, plan limits (Free: 3 projects / 5 members; Pro: unlimited), plus instant test-mode fallback when Stripe keys are omitted.

---

## Role Permissions Matrix

| Action | Owner | Admin | Member | Viewer |
| --- | :---: | :---: | :---: | :---: |
| View boards, tasks, analytics, activity | ✅ | ✅ | ✅ | ✅ |
| Create/edit/move/comment on tasks | ✅ | ✅ | ✅ | ❌ |
| Create projects | ✅ | ✅ | ✅ | ❌ |
| Invite & manage members / edit projects | ✅ | ✅ | ❌ | ❌ |
| Manage billing & Pro subscription | ✅ | ❌ | ❌ | ❌ |

---

## Tech Stack

| Area | Stack |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query v5, Zustand, `@dnd-kit`, Recharts, Socket.io Client, Lucide Icons |
| **Backend** | Node.js, Express, TypeScript, Mongoose 8, Socket.io 4, BullMQ 5, ioredis, Zod, Pino, Multer, Swagger/OpenAPI (`swagger-jsdoc`) |
| **Data & Infra** | MongoDB 7, Redis 7, Docker & Docker Compose, Mailpit (local SMTP), GitHub Actions CI/CD |
| **Testing** | Jest + Supertest + `mongodb-memory-server` (API), Vitest + React Testing Library (UI), Playwright (E2E) |

---

## Project Structure

```text
pulseboard/
├── .github/workflows/ci.yml   # Lint, typecheck, unit/API tests, Playwright E2E, deploy hook
├── client/                    # React + TypeScript SPA (see client/README.md)
├── server/                    # Express + Mongoose + Socket.io API (see server/README.md)
├── docs/architecture.md       # Layered flow & index reference
├── docker-compose.yml         # MongoDB, Redis, Mailpit, API server, Nginx client
├── render.yaml                # Render deployment blueprint for API
├── vercel.json                # Vercel SPA rewrite rules for Client
└── package.json               # Root convenience scripts (dev, build, test, lint, seed)
```

---

## Technical Decisions

1. **Embed vs. Reference in MongoDB**:
   - **Embedded**: `Task.attachments` and `Task.labels` are embedded inside `Task` because they are bounded per card and always loaded with the task.
   - **Referenced**: `WorkspaceMember`, `Task`, `Comment`, and `ActivityLog` live in separate collections so workspaces and projects never risk hitting MongoDB's 16 MB BSON limit, avoid write contention on concurrent updates, and support independent cursor pagination and indexing.
2. **Preventing Race Conditions on Real-Time Updates**:
   - Every `Task` stores an integer `version` field incremented atomically (`$inc: { version: 1 }`) on updates and moves.
   - Drag-and-drop and edit calls send `expectedVersion`; the query matches `{ _id, workspaceId, version: expectedVersion }`.
   - If another user updated the card first, MongoDB returns `null` and the API returns `409 Conflict (VERSION_CONFLICT)` with the latest server document so the client reconciles its optimistic cache cleanly.
   - Column ordering uses floating-point `position` gaps (`1000`, `2000`, midpoint `(prev + next) / 2`) so card reordering is a single-document `O(1)` write.
3. **Why Redis?**:
   - **Socket.io Scaling**: `@socket.io/redis-adapter` synchronizes `workspace:<id>` and `user:<id>` broadcasts across multiple API instances.
   - **Analytics Caching**: Aggregation results are cached per workspace/project (`analytics:<workspaceId>`) and invalidated automatically on task mutations.
   - **BullMQ Queues**: Transactional emails run asynchronously with retries and exponential backoff outside HTTP request latency.
   - **Resilient Fallback**: When `REDIS_URL` is unset, the server falls back cleanly to in-memory caching and single-node Socket.io.
4. **Cursor-Based Pagination**:
   - Tasks, comments, activity logs, and notifications paginate via base64url-encoded `(createdAt, _id)` cursors rather than `skip/limit`, preventing duplicate or skipped records during live inserts.

---

## Challenges Solved

- **Optimistic Drag-and-Drop vs. Concurrent Edits**: Combining TanStack Query `onMutate` snapshots with atomic MongoDB `version` checks and Socket.io room broadcasts delivers zero-latency drag-and-drop while preventing silent overwrites.
- **Single-Flight Access Token Refresh**: When multiple parallel requests fail with `401 TOKEN_EXPIRED`, Axios shares a single in-flight `refreshPromise` so only one `/auth/refresh` rotation call executes, preventing false-positive token reuse revocation.

---

## Getting Started

### Option 1: Docker Compose (Recommended)
```bash
docker compose up --build
```
- Web App: `http://localhost`
- API & Swagger UI: `http://localhost:5000/api/docs`
- Mailpit Email Inbox: `http://localhost:8025`

Seed demo data inside the running container:
```bash
docker compose exec server node dist/scripts/seed.js
```

### Option 2: Local Development
```bash
# 1. Install dependencies
npm install
npm --prefix server install
npm --prefix client install

# 2. Copy environment templates
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Seed demo data (requires MongoDB running)
npm run seed

# 4. Start both API and Client in watch mode
npm run dev
```
- Client: `http://localhost:5173`
- API: `http://localhost:5000`
- Swagger UI: `http://localhost:5000/api/docs`

---

## Environment Variables

### Backend (`server/.env`)
| Variable | Default / Example | Description |
| --- | --- | --- |
| `PORT` | `5000` | API HTTP/WebSocket port |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `MONGODB_URI` | `mongodb://localhost:27017/pulseboard` | MongoDB connection string |
| `REDIS_URL` | `redis://localhost:6379` | Optional Redis URL (falls back to memory if blank) |
| `JWT_ACCESS_SECRET` | *(32+ chars)* | Secret for signing short-lived access JWTs |
| `JWT_REFRESH_SECRET` | *(32+ chars)* | Secret for signing refresh JWTs |
| `SMTP_HOST` / `SMTP_PORT` | `localhost` / `1025` | SMTP server (Mailpit in Docker; console log if blank) |
| `STRIPE_SECRET_KEY` | *(optional)* | Stripe secret key (uses demo upgrade mode if blank) |
| `STRIPE_WEBHOOK_SECRET` | *(optional)* | Stripe webhook signing secret |
| `STRIPE_PRO_PRICE_ID` | *(optional)* | Stripe recurring Pro price ID |

### Frontend (`client/.env`)
| Variable | Default / Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api/v1` | Backend API base URL |
| `VITE_SOCKET_URL` | *(blank = same origin)* | Socket.io server URL in split-origin production |

---

## Testing & CI/CD

```bash
# Backend ESLint, TypeScript build, and Jest + Supertest API tests
npm --prefix server run lint
npm --prefix server run build
npm --prefix server test

# Frontend ESLint, Vite build, and Vitest + React Testing Library tests
npm --prefix client run lint
npm --prefix client run build
npm --prefix client test

# Playwright E2E tests (against running client & server)
npm --prefix client run test:e2e
```

GitHub Actions ([.github/workflows/ci.yml](file:///c:/Users/nanda/Desktop/Project%202/pulseboard/.github/workflows/ci.yml)) automatically runs backend lint/build/tests, frontend lint/build/tests, and Playwright E2E smoke tests against MongoDB and Redis service containers on every push and PR.

---

## Deployment

- **Database & Cache**: Provision **MongoDB Atlas** (`MONGODB_URI`) and **Upstash Redis** (`REDIS_URL`).
- **Backend (Render)**: Import `render.yaml`, set secrets (`MONGODB_URI`, `REDIS_URL`, `CLIENT_URL`, `STRIPE_*`), and expose `/api/v1/health`.
- **Frontend (Vercel)**: Deploy `client/` using `vercel.json`, setting `VITE_API_URL` and `VITE_SOCKET_URL` to your Render API URL.
