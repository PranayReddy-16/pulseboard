# PulseBoard Web Client (`client`)

React 18 + TypeScript + Vite + Tailwind CSS frontend for PulseBoard.

## Architecture
```text
src/
├── api/          # Axios instance (single-flight refresh interceptor) & typed endpoint modules
├── store/        # Zustand stores (in-memory auth token, active workspace/role, UI/toasts)
├── hooks/        # useSocket (real-time query invalidation & presence) and useDebounce
├── components/
│   ├── kanban/   # @dnd-kit KanbanBoard, KanbanColumn, TaskCard, CreateTaskModal, TaskDetailModal
│   ├── analytics/# Recharts status bar chart & 14-day velocity area chart
│   ├── layout/   # AppLayout, responsive Sidebar, Topbar, Ctrl+K CommandSearchModal
│   ├── notifications/ # NotificationBell dropdown
│   └── ui/       # Accessible Modal, Skeleton loaders, Badges, ToastContainer
├── pages/        # Lazy-loaded route pages (Dashboard, Board, Activity, Members, Billing, Auth)
└── test/         # Vitest + React Testing Library component specs
```

## Key Features
- **Optimistic Drag-and-Drop**: `@dnd-kit` pointer + keyboard sensors update the TanStack Query cache immediately and roll back automatically if the server returns `409 VERSION_CONFLICT` or an error.
- **Code Splitting & Skeletons**: All pages are lazy-loaded with `React.lazy` + `Suspense` and skeleton placeholders.
- **Accessibility**: Semantic landmarks, ARIA dialog/column labels, keyboard search shortcut (`Ctrl+K` / `Cmd+K`), and keyboard-navigable Kanban cards.

## Commands
```bash
npm run dev       # Start Vite dev server on http://localhost:5173
npm run build     # Type-check and build production bundle to dist/
npm run lint      # Run ESLint
npm test          # Run Vitest + React Testing Library unit tests
npm run test:e2e  # Run Playwright E2E specs
```
