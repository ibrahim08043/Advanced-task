# DesignKit — Component Library & Real-Time UI

A full-stack app showcasing a reusable React component library with live WebSocket-powered notifications.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, serves `/api` and `/ws`)
- `pnpm --filter @workspace/component-library run dev` — run the React frontend (port 23145)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `DATABASE_URL` — Postgres connection string (not used by current features, but provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, Framer Motion, next-themes, Wouter
- API: Express 5 + ws (WebSocket)
- DB: PostgreSQL + Drizzle ORM (provisioned, not yet used)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/` — generated Zod schemas
- `artifacts/api-server/src/lib/websocket.ts` — WebSocket manager, broadcast, auto-notifications
- `artifacts/api-server/src/routes/notifications.ts` — REST endpoints for notifications
- `artifacts/component-library/src/` — React frontend
  - `context/NotificationContext.tsx` — global notification state + WebSocket integration
  - `services/websocket.ts` — WebSocket client with auto-reconnect
  - `components/Header.tsx` — sticky header with bell dropdown + dark mode toggle
  - `pages/home.tsx` — landing page
  - `pages/components.tsx` — component documentation + live demos + code snippets
  - `pages/live.tsx` — real-time notification feed + manual trigger form

## Architecture decisions

- WebSocket server attaches to the same HTTP server as Express (shared port 8080), so the proxy can route both `/api` and `/ws` from one artifact
- Notification history is in-memory (up to 50 items) — suitable for demo; swap for DB if persistence is needed
- Auto-notifications broadcast every 6–10s only when clients are connected (prevents wasted work)
- Context API (not Zustand/Redux) for notification state — sufficient for single-page WebSocket stream
- `next-themes` with `attribute="class"` for dark/light mode — works with the Tailwind `dark:` variant

## Product

- **Component Library** (`/components`): Live, interactive demos of Buttons (variants, sizes, states), Cards (image, simple, stat), Inputs (text, password, error, search), and Toast notifications — each with a copy-paste code snippet
- **Live Notifications** (`/live`): Real-time WebSocket feed with stats panel, animated notification list, "mark all read", manual trigger form (POST /api/notifications/trigger), and auto-reconnect
- **Header**: Persistent notification bell with unread badge, dropdown preview of last 5, connection status dot, dark/light toggle

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- The `/ws` path must be listed in the API server's `artifact.toml` paths array alongside `/api` — the proxy only forwards explicitly listed paths
- After changing `openapi.yaml`, always re-run `pnpm --filter @workspace/api-spec run codegen` before using updated types
- The `lib/api-zod/src/index.ts` manually excludes `./generated/types/triggerNotificationBody` to avoid duplicate export conflicts with `./generated/api`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
