# Industrial Field Assistant

Equipment manual, troubleshooting, and commissioning app for field technicians —
multi-tenant, multi-manufacturer, offline-first, with Supabase-backed sync.

See [app-architecture-design.md](./app-architecture-design.md) for the full
architecture and database design (guiding principles, folder structure,
schema, auth strategy, offline sync/conflict resolution).

## Status

Early scaffolding stage — project structure only, no application code yet.

## Stack (planned)

- React Native (Expo) + TypeScript
- Supabase (Auth + Postgres + RLS)
- Local-first storage (SQLite) with an outbox-based sync engine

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
