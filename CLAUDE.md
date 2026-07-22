# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this project is

An equipment manual / troubleshooting / commissioning app for field technicians.
Multi-tenant, multi-manufacturer, offline-first, syncing to Supabase. Full
architecture and database design lives in
[app-architecture-design.md](./app-architecture-design.md) — read it before
making structural decisions (new tables, new top-level folders, auth/sync
changes).

## Non-negotiable principles (see app-architecture-design.md §1)

- Business logic never lives inside a React component — it belongs in
  `src/domain/`.
- Every company-owned table/model carries `company_id` directly, not just
  reachable via a join.
- Manufacturer is only ever resolved through `equipment_model_id` — never
  duplicate a manufacturer reference onto another table.
- Nothing is overwritten: edits create revisions; report PDFs create new
  immutable `report_versions`, never replace prior ones.
- Every row uses a client-generated UUID and soft-delete (`deleted_at`), so
  offline-created records merge without collisions.
- Storage is swappable behind repository interfaces
  (`src/domain/repositories/`) — never call a storage adapter directly from a
  feature or component.

## Folder structure

See `src/*/README.md` in each directory for its specific purpose, and
app-architecture-design.md §2 for the full rationale.

## Branching

- `main` is protected production; never commit directly to it.
- `develop` is the integration branch; all feature branches are created from it.
- See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full workflow.

## Current stage

**Phase 0 complete: development environment only.** The Expo app shell
(`index.ts` → `src/app/App.tsx`, wrapped in the shared `ErrorBoundary`),
TypeScript + path aliases, ESLint/Prettier, Jest, and CI are set up and
verified on Android/iOS/Web bundling. See
[CODE_STANDARDS.md](./CODE_STANDARDS.md) for naming, folder, repository
pattern, error handling, logging, and testing conventions.

No business features exist yet — no auth, database, repository
implementations, assets, reports, manuals, faults, AI, PDF generation, or QR
scanning. Do not add any of these without confirming scope first; Phase 0 is
deliberately just the shell everything else builds on.
