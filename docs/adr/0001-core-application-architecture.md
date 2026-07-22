# ADR-0001: Core application architecture — Expo React Native, repository pattern, offline-first, isolated business logic

**Status:** Accepted
**Date:** 2026-07-22

## Context

This ADR documents four foundational decisions that were made while writing
`app-architecture-design.md` and `PRD.md`, and executed during Phase 0
(development environment scaffolding). They predate this ADR process; this
document exists to make the reasoning behind them explicit and durable,
since all later work depends on them.

---

## Decision 1: Expo (React Native) as the application framework

### Context

The product (PRD.md §3, §4) must run for technicians on Android and iOS
phones/tablets in the field, needs a Web build (dashboard/office use,
per PRD.md §7 personas like Maintenance Manager), and — per the Phase 0
brief — the architecture must leave room for an Electron-packaged Windows
build later. That's three-to-four platform targets from what is effectively
one team and one codebase.

### Alternatives Considered

- **Separate native iOS + Android codebases.** Doubles implementation and
  maintenance cost for every feature; no natural path to a Web or Electron
  build at all.
- **Flutter.** Strong cross-platform story for mobile, but a separate
  language/ecosystem (Dart) with a weaker/less direct path to a
  browser-based Web build and no realistic Electron reuse.
- **Plain web PWA (no native shell).** Simpler tooling, but materially
  weaker offline device API access (camera, background sync behavior varies
  by browser) and no realistic path to the native barcode/QR scanning or
  camera-OCR features already named as post-MVP (PRD.md §15) without a
  native shell eventually being bolted on anyway.
- **Ionic/Capacitor.** Viable cross-platform contender, but Expo's managed
  workflow, OTA update story, and React Native's larger native-module
  ecosystem were judged a better fit for a small team shipping to four
  targets.

### Decision

Use Expo (managed workflow) + React Native + TypeScript as the application
framework, with `react-native-web` providing the Web target from the same
codebase. Electron packaging, when it happens, wraps the Web build rather
than being a second native implementation.

### Consequences

- One codebase, one team, one component model across Android/iOS/Web, with
  Electron a comparatively small wrapping effort later rather than a
  rewrite.
- We inherit Expo's SDK release cadence and its managed-workflow
  constraints — a native module without an Expo-compatible wrapper may
  eventually force an bare-workflow ejection for a specific feature.
- Performance-critical or deeply platform-specific native features (if any
  arise) will cost more here than in a fully native codebase. Nothing in
  the current MVP scope (PRD.md §7) is expected to require that.

---

## Decision 2: Repository pattern for all storage access

### Context

Storage is deliberately swappable: local-first today (SQLite/IndexedDB),
Supabase-backed sync from early on (app-architecture-design.md §1, §6).
Both adapters must produce rows that merge cleanly (same UUID generation,
soft-delete, and company-scoping semantics), and business logic needs to be
testable without a real database.

### Alternatives Considered

- **Call the storage client directly from features/components** (e.g. a
  screen calling the Supabase client or a SQLite query directly). Fast to
  write initially, but couples every feature to one backend, makes testing
  business logic require a real (or heavily mocked) database, and makes
  swapping or dual-running local/remote storage require touching every call
  site instead of one adapter.
- **A generic ORM with no repository abstraction on top.** Solves query
  ergonomics but doesn't solve the swappable-backend or
  identical-semantics-across-adapters requirement on its own.

### Decision

Features and UI components depend only on repository interfaces defined in
`src/domain/repositories/` (e.g. `IAssetRepository`). Concrete
implementations live in `src/data/local/` and `src/data/supabase/` and must
honor the same contract — client-generated UUIDs, soft-delete instead of
hard delete, and default exclusion of deleted rows (see
app-architecture-design.md §6, and `CODE_STANDARDS.md`'s Repository Pattern
Rules).

### Consequences

- Domain logic can be unit-tested against an in-memory/fake repository
  without touching SQLite or Supabase.
- Switching or dual-writing between local and remote storage touches the
  adapter layer, not every caller.
- Adds real boilerplate: every entity needs an interface plus at least one
  implementation, and both implementations must be kept behaviorally
  identical — enforced going forward via a shared contract test suite per
  `CODE_STANDARDS.md`'s Testing Expectations, not just code review.

---

## Decision 3: Offline-first, not online-with-offline-fallback

### Context

The primary personas (PRD.md §4 — Industrial Electrician, Instrumentation
Technician) work in basements, plant floors, and remote sites where
connectivity is frequently absent, not just occasionally degraded. PRD.md
§5's problem #2 names this directly: "tools that require a live connection
are unusable exactly when they're needed most." The Vision (PRD.md §1) — the
app as "the first thing a technician opens" on arriving at a job site — is
not achievable if the app degrades when there's no signal.

### Alternatives Considered

- **Online-only, with error states when disconnected.** Fails the core use
  case outright: a technician mid-commissioning in a basement with no
  signal would be blocked from finishing the job's paperwork.
- **Build online-first, retrofit offline support later.** Rejected because
  retrofitting is materially harder than designing for it: every entity
  would need client-generated UUIDs and soft-delete added after the fact,
  every write path would need outbox integration bolted on, and every
  screen would need re-auditing for assumptions about immediate server
  round-trips. Designing these in from the schema up
  (app-architecture-design.md §3) is the reason retrofitting was ruled out,
  not just a preference.

### Decision

Local-first architecture: every write (create/update/soft-delete) commits
to local storage immediately and is queued in a `sync_outbox`; a background
process drains the queue against Supabase when connectivity is available,
using the conflict rules documented in app-architecture-design.md §7. Every
row carries a client-generated UUID and `deleted_at` specifically to make
this possible without collisions.

### Consequences

- Delivers the product's core value proposition — full functionality with
  zero connectivity — rather than a degraded fallback mode.
- Introduces real complexity: conflict resolution semantics per data
  category (append-only vs. mutable vs. status fields vs. soft-deletes —
  see the table in app-architecture-design.md §7), eventual-consistency
  reasoning, and a wider test matrix (offline, online, and the sync
  boundary itself, per `CODE_STANDARDS.md`'s Testing Expectations).
- Explicitly forecloses real-time multi-user co-editing of the same record
  for MVP (PRD.md §8, Out-of-Scope) — that's a fundamentally different
  problem (live conflict merging) from offline divergence reconciliation,
  and solving both at once was rejected as out of scope for v1.

---

## Decision 4: Business logic isolated from UI components

### Context

Report generation, the commissioning engine, fault lookup, sync conflict
resolution, and auth logic all need to be unit-testable without a rendering
environment, and portable across whatever UI surface eventually renders
them (native screens today, potentially an Electron-specific shell later).
`app-architecture-design.md` §1 states this as a guiding principle from the
outset: "Business logic never lives inside a React component."

### Alternatives Considered

- **Logic colocated inside components/hooks.** Faster to write in the
  moment, but untestable without a rendering environment, prone to
  duplicating the same rule across multiple screens that need it, and
  couples business rules to whichever UI framework happens to render them —
  a real risk given this project already targets four platform surfaces.

### Decision

`src/domain/` contains pure TypeScript with no React, React Native, or
direct storage imports. UI components and features call into
`src/domain/services/` and repository interfaces only; a domain file that
imports from `react-native` or reaches into `src/data/` directly is
considered misplaced (see `CODE_STANDARDS.md`'s Folder Conventions).

### Consequences

- Business rules are unit-testable in isolation and reusable regardless of
  which UI layer is currently rendering them.
- Requires ongoing discipline to resist the shortcut of putting "just this
  one bit of logic" in a component — `CODE_STANDARDS.md` exists partly to
  keep this consistent as more contributors touch the codebase.

---

## References

- `app-architecture-design.md` §1 (Guiding Principles), §6 (Repository
  Pattern), §7 (Offline Sync & Conflict Resolution)
- `PRD.md` §1 (Vision), §2 (Product Principles), §5 (Problems Being Solved)
- `CODE_STANDARDS.md` (Repository Pattern Rules, Folder Conventions)
