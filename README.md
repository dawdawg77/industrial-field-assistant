# Industrial Field Assistant

Equipment manual, troubleshooting, and commissioning app for field technicians —
multi-tenant, multi-manufacturer, offline-first, with Supabase-backed sync.

See [app-architecture-design.md](./app-architecture-design.md) for the full
architecture and database design, and [PRD.md](./PRD.md) for the product
blueprint (vision, personas, MVP scope, roadmap).

## Status

**Phase 0 — development environment.** The Expo app shell, TypeScript,
linting, formatting, testing, and CI are set up. No business features
(auth, database, repositories, reports, manuals, faults) exist yet.

## Stack

- React Native (Expo, SDK 57) + TypeScript, targeting Android, iOS, and
  Expo Web — with an eye toward an Electron-packaged Windows build later
- Supabase (Auth + Postgres + RLS) — not yet wired up
- Local-first storage (SQLite) with an outbox-based sync engine — not yet
  implemented

## Getting started

```
npm install
npm start          # Expo dev server (press a/i/w for Android/iOS/Web)
npm run web         # Web directly
npm run typecheck
npm run lint
npm test
```

See [CODE_STANDARDS.md](./CODE_STANDARDS.md) for naming, folder, error
handling, logging, and testing conventions.

## Project layout

See `app-architecture-design.md` §2 for the full rationale. Top level:

```
src/
  app/          # App shell: routing, providers, root layout
  domain/       # Pure business logic — no React, no storage code
  data/         # Storage adapters (local + Supabase) and sync engine
  features/     # Feature modules (manual, troubleshooting, commissioning, ...)
  components/   # Shared UI components
  hooks/
  lib/
  types/
tests/
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for the branching model and workflow.
