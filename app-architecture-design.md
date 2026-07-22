# Equipment Manual / Troubleshooting / Commissioning App
## Architecture & Database Design (v2)

*Revision note: v2 incorporates required changes — manufacturer resolved only through equipment_model, company_id denormalized onto all company-owned tables, immutable report versioning, Supabase Auth as the committed auth strategy, versioned catalog content, UUIDs + soft-delete throughout, and documented conflict resolution for offline sync.*

---

## 1. Guiding Principles

- **Multi-tenant from day one**: every company-owned row carries `company_id` directly — not just reachable via a join — so Row Level Security, offline filtering, and sync can all filter on a single column without traversing relationships.
- **Multi-manufacturer from day one**: manufacturer is *only* ever resolved through `equipment_model_id`. No table stores manufacturer redundantly.
- **Business logic never lives inside a React component.**
- **Storage is swappable** behind repository interfaces — local-first today, Supabase-backed sync from v1 auth onward.
- **Nothing is overwritten.** Edits create revisions; report PDFs create new immutable versions, never replace old ones.
- **Every row is globally identifiable and mergeable.** UUIDs everywhere, soft-delete everywhere, so two offline devices can generate records independently and reconcile later without ID collisions.

---

## 2. Folder Structure

```
src/
  app/                      # App shell: routing, providers, root layout
    App.tsx
    routes.tsx
    providers/               # Auth, Theme, QueryClient, RepositoryProvider

  domain/                    # Pure TypeScript. No React. No UI. No storage code.
    models/                  # Entity types/interfaces
    services/                # reportGenerator, commissioningEngine, faultLookupService,
                              # syncConflictResolver, authService
    repositories/            # Interfaces only
    validation/              # zod schemas shared by forms + services

  data/
    local/                   # SQLite/IndexedDB adapter (offline-first default)
    supabase/                # Supabase adapter (Auth + Postgres + RLS)
    sync/                    # Sync engine: outbox queue, conflict resolution, retry
    seed/                    # Manufacturer/model/fault/parameter seed data
    migrations/

  features/
    manual/
    troubleshooting/
    commissioning/
    reports/
    assets/
    customers-sites/
    settings/
    auth/

  components/
    ui/
    layout/

  hooks/
  lib/                       # PDF generation, formatting, file/image handling
  types/

tests/
```

---

## 3. Identifiers, Soft Delete & Tenancy — Applied to Every Table

Unless noted otherwise, **every table below** includes these columns implicitly (omitted from individual table listings to avoid repetition):

```
id            uuid, primary key, generated client-side (uuid v4) so offline-created
              rows never collide when synced
created_at    timestamptz
updated_at    timestamptz
deleted_at    timestamptz, nullable   -- soft delete; rows are never hard-deleted
              so sync and audit history stay intact
```

Every **company-owned** table additionally includes:
```
company_id    uuid, fk -> companies.id, NOT NULL   -- denormalized directly onto the
              row itself, not just reachable via a join, specifically so that:
              (a) Postgres Row Level Security can filter with a single-column policy
              (b) offline queries can filter/scope without joins
              (c) sync can partition by company cheaply
```

Shared **catalog** tables (manufacturers, equipment_models, manuals, parameters, faults, commissioning_procedures/steps) are **not** company-owned and do not carry `company_id` — they belong to the platform, not a tenant.

---

## 4. Database Schema (Normalized, v2)

### Tenancy & People
```
companies
  id, name, logo_url, address, phone, email, subscription_tier

users                                    -- mirrors Supabase Auth users
  id (= Supabase auth.users.id, uuid), company_id, name, email,
  role (enum: owner, admin, technician)

permissions
  id, company_id, user_id (fk -> users), resource, action
```

### Customers & Physical Locations
```
customers
  id, company_id, name, contact_name, phone, email, address

sites
  id, company_id,          -- ADDED: previously only reachable via customer_id
  customer_id (fk -> customers), name, address, gps_lat, gps_lng, notes
```

### Manufacturer / Equipment Catalog (shared, versioned, not company-owned)
```
manufacturers
  id, name, website, logo_url

equipment_models
  id, manufacturer_id (fk), category (enum: VFD, POC/HMI, PLC, sensor, other),
  model_name, model_number, description
```

### Versioned Catalog Content

Manuals, parameters, faults, and commissioning procedures are the content a report is built from. Because manufacturers revise manuals and firmware over time, **each of these is versioned as an immutable snapshot set**, and every report pins to the exact version it used — so a report generated two years ago still reflects the parameter definitions and fault text that existed at the time, even if the catalog has since been updated.

```
manuals
  id, equipment_model_id (fk), title, version_label, revision_date,
  file_url, is_current (bool)
  -- a manual revision is a NEW row, never an edit to an existing one

catalog_versions                          -- NEW: groups a coherent snapshot of
  id, equipment_model_id (fk),            -- parameters + faults + commissioning steps
  version_label,                          -- as they existed together at a point in time
  effective_date, is_current (bool), source_manual_id (fk -> manuals)

parameters
  id, catalog_version_id (fk),            -- CHANGED: versioned via catalog_versions
  parameter_code, name, description, adjustable_range,
  factory_default, unit, access_group, page_reference,
  firmware_min, firmware_max

faults
  id, catalog_version_id (fk),            -- CHANGED: versioned via catalog_versions
  code, fault_type (enum: fault, alarm), title, description,
  possible_causes, recommended_actions,
  safety_warning_level (enum: none, caution, danger),
  firmware_min, firmware_max

fault_related_parameters
  fault_id (fk), parameter_id (fk)

fault_references
  id, fault_id (fk), label, manual_id (fk), page_reference

commissioning_procedures
  id, catalog_version_id (fk),            -- CHANGED: versioned via catalog_versions
  name, version_label

commissioning_steps
  id, procedure_id (fk), step_number, phase (enum: facility, field, optional),
  parameter_id (fk, nullable), description, factory_default, order_index
```

**Why `catalog_version_id` rather than versioning each table separately:** parameters, faults, and commissioning steps for a given equipment model are authored together from one manual revision. Grouping them under one `catalog_versions` row means a report can reference a *single* ID (`catalog_version_id`) and unambiguously reconstruct exactly which parameter definitions, fault text, and commissioning template were in effect — rather than reconciling three independent version numbers.

### Assets
```
assets
  id, company_id, customer_id (fk), site_id (fk),
  equipment_model_id (fk),                -- CHANGED: manufacturer_id REMOVED.
                                           -- Manufacturer is only ever resolved via
                                           -- equipment_models.manufacturer_id — a join,
                                           -- never a duplicated column.
  tag_number, serial_number, firmware_version,
  install_date, status (enum: active, decommissioned, in_repair)
```

### Service Reports
```
service_reports
  id, company_id, asset_id (fk), technician_id (fk -> users),
  customer_id (fk), site_id (fk),
  report_type (enum: commissioning, troubleshooting, maintenance),
  commissioning_procedure_id (fk, nullable),
  catalog_version_id (fk),                -- pins which catalog snapshot this job used
  status (enum: draft, final)
  -- NOTE: no pdf_url or generated_at here anymore — see report_versions below.
  -- service_reports is the *working* record; report_versions is the immutable output.

report_step_values
  id, company_id,                         -- ADDED
  report_id (fk), commissioning_step_id (fk),
  set_value, note, edited_by (fk -> users)

report_measurements
  id, company_id,                         -- ADDED
  report_id (fk), label, value, unit

photos
  id, company_id,                         -- ADDED
  owner_type (enum: asset, report, note), owner_id,
  url, caption, taken_at, uploaded_by (fk -> users)

notes
  id, company_id,                         -- ADDED
  owner_type (enum: asset, report), owner_id,
  author_id (fk -> users), body
```

### Immutable Report Versioning (NEW)

Generating a PDF must never overwrite a prior report version — each generation is a permanent, retrievable snapshot.

```
report_versions
  id, company_id, report_id (fk -> service_reports),
  version_number (int, increments per report_id),
  snapshot_json (jsonb — a full denormalized copy of the report at generation time:
                 asset details, all step values + notes, measurements, photos refs,
                 customer/site/technician info, and the catalog_version_id used),
  pdf_url, generated_by (fk -> users), generated_at
```

`snapshot_json` is deliberately a **frozen copy**, not a live join. Even if `report_step_values` are edited afterward (e.g. the drive gets reprogrammed and values change), `report_versions` rows already generated are untouched — the technician can always retrieve "the PDF as it looked on March 3rd" regardless of later edits. Regenerating the report after edits simply inserts `version_number + 1`; it never updates `version_number` in place.

### History & Audit
```
repair_history
  id, company_id,                         -- ADDED
  asset_id (fk), report_id (fk, nullable),
  description, parts_used, date, technician_id (fk -> users)

revisions
  id, company_id,                         -- ADDED
  entity_type, entity_id, changed_by (fk -> users), changed_at,
  before_snapshot (jsonb), after_snapshot (jsonb)
```

---

## 5. Authentication (Decided)

- **Supabase Auth**, email/password for v1. `users.id` *is* `auth.users.id` — no separate mapping table.
- **UUIDs** issued by Supabase Auth are the canonical user identifier used throughout the schema (`technician_id`, `edited_by`, `generated_by`, `author_id`, `uploaded_by` all reference `users.id`).
- **Offline session caching**: on successful login, the session token and a minimal user/company profile are cached locally (encrypted at rest on-device) so the app remains usable without connectivity; the cached session is revalidated opportunistically when connectivity returns.
- **Optional PIN unlock** is a later, additive convenience layer on top of the cached session (quick re-entry into an already-authenticated device) — it is not a replacement for Supabase Auth and requires no schema changes when added.
- **Row Level Security**: because every company-owned table carries `company_id` directly (§3), RLS policies are uniform and simple — `company_id = auth.jwt() -> company_id` (via a claim or a `users` lookup) on every table, with no per-table special-casing.

---

## 6. Repository Pattern

Unchanged in principle from v1 — features depend only on repository interfaces (`domain/repositories/`), never on a concrete store. What changes in v2 is that the local adapter and the Supabase adapter must now agree on **UUID generation, soft-delete semantics, and company scoping**, since both need to produce rows that merge cleanly:

```ts
export interface IAssetRepository {
  getById(id: string): Promise<Asset | null>;
  listByCompany(companyId: string): Promise<Asset[]>;   // excludes deleted_at rows by default
  create(asset: NewAsset): Promise<Asset>;               // id generated client-side (uuidv4)
  update(id: string, changes: Partial<Asset>): Promise<Asset>; // writes to `revisions` first
  softDelete(id: string): Promise<void>;                 // sets deleted_at, never deletes the row
}
```

---

## 7. Offline Sync & Conflict Resolution (NEW — documented, not yet implemented)

**Model:** local-first with an outbox queue. Every write (create/update/soft-delete) is written locally immediately and appended to a `sync_outbox` table (`entity_type`, `entity_id`, `operation`, `payload`, `client_timestamp`, `synced: bool`). A background sync process drains the outbox against Supabase when connectivity is available.

**Conflict categories and resolution strategy:**

| Data type | Resolution strategy | Rationale |
|---|---|---|
| **Append-only data** (`photos`, `notes`, `repair_history`, `revisions`, `report_versions`) | No conflict possible — always an insert, never an update. Two offline devices creating rows simultaneously simply produces two rows (distinct UUIDs). | Nothing here is ever edited in place, so there's nothing to reconcile. |
| **Mutable single-owner fields** (`report_step_values.set_value/note`, `assets` fields, `customers`/`sites` fields) | **Last-write-wins by `updated_at`**, compared using server-authoritative timestamps at sync time (not client clocks, which can drift). The losing write is not discarded — it's preserved as a `before_snapshot` in `revisions`, so no data is silently lost even when it doesn't "win." | Simple, predictable, and the audit trail means a technician can always see what the losing edit contained if a dispute arises. |
| **service_reports.status** (draft → final) | **Final wins over draft** regardless of timestamp — once any device marks a report final, it cannot be silently reverted to draft by a stale sync. | Prevents an offline device with stale state from accidentally "un-finalizing" a report another technician already closed out. |
| **report_versions** | Never conflicts — `version_number` is assigned atomically server-side at sync time (not client-side), so two offline-generated PDFs for the same report simply become sequential versions, never a collision. | Guarantees the immutability guarantee in §4 holds even under concurrent offline generation. |
| **Soft-deletes** | **Delete wins over concurrent edit.** If one device edits a row and another soft-deletes it before sync, the delete is applied and the edit is preserved only in `revisions`, not silently lost. | Matches technician expectation that decommissioning/removal is a deliberate, higher-priority action. |

**What is explicitly out of scope for v1:** real-time multi-user co-editing of the same report simultaneously online (e.g. Google-Docs-style live merge). v1 assumes a single technician owns a given report at a time; the conflict rules above exist to handle *offline divergence*, not concurrent live editing.

---

## 8. Report Generation

Reports are rendered from `service_reports` + joined current data through `domain/services/reportGenerator.ts`, but the **output written to `report_versions.snapshot_json`** is what the PDF is actually built from and what's retrieved later — never a live re-join. This guarantees a historical PDF never silently changes if underlying rows are edited afterward.

---

## 9. Why This Scales

- **RLS-ready**: every company-owned table can be locked down with an identical, single-column policy because `company_id` is always present directly on the row (§3).
- **Sync-ready**: UUIDs generated client-side + soft-delete + append-only history tables mean two offline devices never produce colliding or silently-lost data.
- **Manufacturer-neutral**: assets, faults, and parameters all resolve manufacturer through exactly one path (`equipment_model_id → manufacturers`), so adding a third manufacturer touches only catalog tables.
- **Historically accurate reporting**: `catalog_version_id` + `report_versions.snapshot_json` together guarantee a report generated today still reads correctly in five years, even after manuals are revised and catalog data changes.

---

## 10. Future Features — Still Additive, Unchanged From v1

AI troubleshooting, camera OCR, barcode/QR scanning, cloud sync, offline mode, team accounts/permissions, inventory, work orders, calibration records, and preventative maintenance all remain purely additive (new tables/modules, no changes to tables above) — see the v1 rationale, which still holds under this schema.

---

## 11. Remaining Open Decisions

- Exact RLS policy syntax/testing strategy (per-table Postgres policies vs. a shared Postgres function).
- Whether `revisions.before_snapshot`/`after_snapshot` store full-row JSON or field-level diffs — still open, now lower-stakes since append-only tables (§7) cover most of what used to worry about overwrite risk.
- Faults/alarms UI presentation (merged vs. split) — unaffected by this revision, schema supports either.
