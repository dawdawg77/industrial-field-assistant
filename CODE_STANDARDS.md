# Code Standards

Concrete conventions for writing code in this repository. For branching and
PR workflow, see [CONTRIBUTING.md](./CONTRIBUTING.md). For the _why_ behind
these rules, see [CLAUDE.md](./CLAUDE.md) and
[app-architecture-design.md](./app-architecture-design.md).

---

## Naming Conventions

- **Files:** `PascalCase.tsx` for React components (`AssetDetailScreen.tsx`),
  `camelCase.ts` for everything else (`reportGenerator.ts`, `useSyncStatus.ts`).
- **Components:** `PascalCase`, named after what they render, not how
  (`FaultDetailCard`, not `FaultDetailCardV2` or `FaultDetailCardNew`).
- **Hooks:** `camelCase` prefixed with `use` (`useAssetTimeline`).
- **Types/interfaces:** `PascalCase`, no `I` prefix (`Asset`, not `IAsset`).
  Repository interfaces are the one exception, per the architecture doc's
  existing convention (`IAssetRepository`) — match what's already there.
- **Constants:** `UPPER_SNAKE_CASE` for true constants (`MAX_PHOTO_SIZE_MB`),
  `camelCase` for config objects.
- **Booleans:** prefix with `is`/`has`/`should` (`isSyncing`, `hasConflict`).
- **Path aliases:** import via the configured aliases
  (`@domain/*`, `@data/*`, `@features/*`, `@components/*`, `@hooks/*`,
  `@lib/*`, `@types/*`, `@app/*`) rather than long relative paths
  (`../../../domain/services/...`).

---

## Folder Conventions

Follow the structure in app-architecture-design.md §2 — don't introduce new
top-level folders under `src/` without updating that document first, since
it's the source of truth for the shape of the codebase.

- `src/domain/` — pure TypeScript, no React, no direct storage calls. If a
  file here imports from `react-native` or `src/data/`, that's a sign it's
  in the wrong place.
- `src/data/` — storage adapters and sync. Only code that implements a
  `src/domain/repositories/` interface lives here.
- `src/features/<name>/` — one folder per feature module (`manual`,
  `troubleshooting`, `commissioning`, `reports`, `assets`,
  `customers-sites`, `settings`, `auth`). Screens, feature-local components,
  and feature-local hooks live inside the relevant feature folder, not in
  the shared `src/components/` or `src/hooks/`.
- `src/components/` — only for components genuinely shared across two or
  more features. A component used by one feature belongs in that feature's
  folder, not here.
- `tests/` — mirrors the `src/` structure (`tests/app/`, `tests/lib/`,
  `tests/domain/`, etc.) rather than colocating `*.test.ts` next to source
  files.

---

## Repository Pattern Rules

Per app-architecture-design.md §6 — this is non-negotiable, not a style
preference:

- Features and UI components call only `src/domain/repositories/` interfaces
  — never a concrete `src/data/local/` or `src/data/supabase/` adapter
  directly.
- A repository interface method signature must be identical in intent
  regardless of which adapter implements it — callers should never need to
  know or care which storage backend is active.
- Every `create()` generates its `id` client-side (uuid v4) — never rely on
  a server-assigned ID, since offline-created rows must never collide on
  sync.
- `update()` writes a `revisions` entry before applying the change — history
  is not optional cleanup, it's part of what "update" means in this codebase.
- `softDelete()` sets `deleted_at`; there is no `hardDelete()`. If you think
  you need one, that's a sign the requirement needs to be re-examined against
  app-architecture-design.md §1, not implemented.
- List methods exclude soft-deleted rows by default; a caller that actually
  wants deleted rows (e.g. an audit view) asks for that explicitly rather
  than the default behavior silently including them.

---

## Error Handling

- **UI layer:** every top-level screen renders inside the shared
  `ErrorBoundary` (`src/components/layout/ErrorBoundary.tsx`) so a component
  crash degrades to a recoverable error state, not a blank screen. Don't add
  ad-hoc `try/catch` around rendering — let the boundary do its job.
- **Domain/service layer:** throw typed errors (a small hierarchy of
  `Error` subclasses per concern — e.g. a sync conflict error vs. a
  validation error), not bare strings. Catch and handle at the boundary that
  can actually do something about it (e.g. the sync engine catches conflict
  errors; a form catches validation errors) — don't swallow errors silently
  in between.
- **Never catch-and-ignore.** A `catch` block either handles the error
  meaningfully (retry, fall back, surface to the user) or logs it via the
  logger and rethrows/propagates — it never just disappears.
- **Offline/sync errors** are expected, not exceptional — a failed sync
  attempt logs at `warn` (not `error`) and retries per the outbox logic in
  app-architecture-design.md §7, since "device is offline" is normal
  operation for this app, not a bug.

---

## Logging

Use `createLogger('ScopeName')` from `@lib/logger` — don't call
`console.*` directly outside of that module.

- `debug` — verbose detail useful only while actively working on that code
  path (state transitions, cache hits/misses).
- `info` — a notable, expected event (screen mounted, sync completed,
  report finalized).
- `warn` — something recoverable happened that's still worth knowing about
  (a sync retry, a fallback path taken).
- `error` — something failed and didn't recover; always pass the underlying
  `Error` (or its `message`/`stack`) as context, not just a description.
- Scope names should match the file or feature producing the log
  (`createLogger('AssetRepository')`, `createLogger('SyncEngine')`) so log
  output is filterable.
- Never log secrets, tokens, or full customer PII payloads — log
  identifiers (`assetId`, `reportId`), not entire record contents.

---

## Testing Expectations

- **Framework:** Jest with `jest-expo`, tests live under `tests/` mirroring
  `src/`.
- **Domain logic** (`src/domain/services/`, `src/domain/validation/`)
  requires unit tests — this is pure TypeScript with no rendering
  dependency, so there's no excuse for it to be untested.
- **Repository implementations** are tested against the same shared
  contract test suite regardless of adapter (local vs. Supabase), so both
  adapters are verified to actually behave identically — per
  app-architecture-design.md §6's requirement that callers never need to
  know which one is active.
- **Components** get a smoke test at minimum (renders without throwing);
  components with real interaction logic get behavior tests, not just
  snapshot tests — a snapshot only tells you something changed, not whether
  it's correct.
- **Sync/conflict resolution logic** (app-architecture-design.md §7) needs
  explicit test cases per conflict category in that table, not just the
  happy path.
- A bug fix includes a regression test that fails before the fix and passes
  after — otherwise the same bug can silently come back.
- `npm test`, `npm run typecheck`, and `npm run lint` must all pass before
  opening a PR; CI enforces this, but check locally first so CI is a
  confirmation, not a discovery step.

---

## Commit Message Format

- Written in the imperative mood, present tense: "Add asset timeline
  aggregation" not "Added" or "Adds".
- First line under ~72 characters, summarizing _what_ changed; body (if
  needed) explains _why_, not a restatement of the diff.
- Reference the relevant architecture/PRD section when a commit implements
  or deviates from a documented decision (e.g. "per PRD.md §12, Asset
  Timeline").
- One logical change per commit — don't bundle an unrelated refactor into a
  feature commit.
- Co-authored commits (e.g. AI-assisted changes) keep the standard
  `Co-Authored-By:` trailer rather than mentioning it in the subject line.
