# Product Requirements Document

## Industrial Field Assistant — Equipment Manual / Troubleshooting / Commissioning App

*Status: approved in principle. This document is the product blueprint and
precedes any framework or application code. Technical grounding comes from
[app-architecture-design.md](./app-architecture-design.md); this doc defines
the product surface that architecture supports.*

---

## 1. Vision

Build the best field service and industrial commissioning platform for
technicians.

The application should become the **first thing a technician opens** when
arriving at a job site — before a paper manual, before a call back to the
office, before a guess. Every feature decision in this product is weighed
against that bar: does it get a technician oriented on an asset, and moving
toward a resolution, faster than any alternative they have today?

---

## 2. Product Principles

- **Offline First.** The app must be fully usable with zero connectivity —
  not degraded, not read-only, fully usable — since plant floors, basements,
  and remote sites are exactly where connectivity is worst and the app is
  needed most. See app-architecture-design.md §7 for the sync model this
  guarantees.
- **Asset Centric.** Almost every field task starts with "which piece of
  equipment am I looking at." Manuals, troubleshooting, commissioning,
  reports, and history are all reached from the asset, not hunted for
  independently.
- **Search Before Navigation.** A technician who already knows the fault
  code, model number, or asset tag should never be forced to drill down
  through Customer → Site → Asset to get there. Search is a first-class entry
  point everywhere, not a fallback.
- **Every Action Creates History.** Nothing a technician does simply
  overwrites prior state — edits produce `revisions`, and asset activity
  accumulates into a permanent, queryable record (see §12, Asset Timeline).
- **Reports Are Immutable.** A generated report version is a permanent
  snapshot. It is never edited or replaced in place — see
  app-architecture-design.md §4/§8 on `report_versions`.
- **Never Lose Customer Data.** Soft-delete, revisions, and the offline
  outbox exist so that no combination of poor connectivity, concurrent
  edits, or accidental deletion ever silently destroys a customer's service
  history.
- **Business Logic Never Lives Inside UI Components.** Matches
  app-architecture-design.md §1 — domain logic is testable, portable, and
  independent of whatever UI framework renders it.
- **Fast Enough to Use While Wearing Gloves in the Field.** Large tap
  targets, minimal required typing, and short paths to the core tasks
  (look up a fault, log a value, finish a report) are a design constraint,
  not a polish pass — this is used with gloves on, on a cracked screen, in
  bad light, standing up.

---

## 3. Target Users

The app is used by **field service companies** — businesses whose
technicians install, troubleshoot, and maintain industrial equipment (VFDs,
PLCs, POC/HMI panels, sensors, etc.) at customer sites. Each company is a
tenant (`companies` in the schema); users belong to exactly one company.

| Role (`users.role`) | Who they are | Primary needs |
|---|---|---|
| **Technician** | Field staff physically at customer sites, often with poor/no connectivity | Fast fault lookup, guided commissioning steps, ability to complete and submit a full job offline |
| **Admin** | Office/dispatch staff | Manage customers, sites, assets; review reports |
| **Owner** | Company principal/manager | Everything Admin can do, plus company profile and user management |

Secondary, non-app-user stakeholders that the data model represents but who
do not log in during MVP: the **customer** (site owner) and their **site**
contacts — reports and history are ultimately produced *for* them, but they
don't have accounts in v1.

**Access model (MVP):** every authenticated user within a company can access
that company's customers, sites, assets, manuals, reports, and history.
There is no per-technician assignment or restriction — see §6 (Non-Goals)
and §8 (Out-of-Scope).

---

## 4. Personas

### Industrial Electrician

- **Goals:** quickly diagnose the cause of a fault/alarm, avoid repeat truck
  rolls, commission new drives correctly the first time, produce a report
  the customer or employer trusts without a follow-up call.
- **Daily workflow:** drives between several sites a day, carries a
  tablet/phone, works in gloves and PPE, frequently loses signal in motor
  rooms and basements, gets interrupted mid-task, has to document findings
  before leaving site.
- **Pain points:** paper manuals across manufacturers are heavy, outdated,
  or missing; no signal means no lookup; retyping values with dirty or
  gloved hands is slow; a supervisor who only gets a verbal summary doesn't
  fully trust it.
- **Success criteria:** any fault code for the manufacturers they work with
  is one search away; the job's paperwork is done before leaving the truck
  at the curb; "I'll email the report later" never happens.

### Instrumentation Technician

- **Goals:** verify parameter settings against factory defaults and
  commissioning specs, confirm firmware compatibility, produce a defensible
  historical record in compliance-heavy environments (process plants,
  utilities).
- **Daily workflow:** works from commissioning checklists, cross-references
  parameter tables constantly, takes many precise measurements, documents
  thoroughly enough to survive an audit.
- **Pain points:** parameter documentation is scattered across manuals of
  varying vintages; hard to tell if a measured value is in spec without
  flipping between a physical manual and the equipment; no continuous
  record ties an instrument's history together over years.
- **Success criteria:** every parameter and measurement they record is
  timestamped and tied to the exact catalog version in effect at the time;
  "everything that's ever happened to this transmitter" is one view away
  (§12, Asset Timeline).

### Maintenance Manager

- **Goals:** visibility into what's been done across all assets and sites
  without chasing technicians for updates; confidence that reports are
  consistent and complete; audit-ready history for compliance or insurance.
- **Daily workflow:** reviews reports at day's or week's end, plans upcoming
  work from asset history and open issues, fields customer questions about
  equipment status.
- **Pain points:** today, relies on technicians remembering to file
  paperwork; no cross-asset view of trends (e.g. which drives fault most
  often); no single view of an asset's full history when a customer
  disputes a bill or an incident occurs.
- **Success criteria:** can open any asset and see its complete timeline
  without calling the technician who did the work; trusts that a report
  retrieved today exactly matches what was handed to the customer at the
  time it was generated.

### Contractor

- **Goals:** look professional and consistent to the end customer
  regardless of which client or job they're currently working under;
  minimize admin overhead, since they're paid for time on tools, not
  paperwork.
- **Daily workflow:** shows up to unfamiliar sites and assets more often
  than an in-house technician, is frequently the sole point of contact on
  site, and has to produce the entire report themselves with no office
  support.
- **Pain points:** unfamiliar equipment models mean more manual lookups; no
  institutional memory of a given site's assets; the generated report *is*
  what justifies the invoice, so it has to look right on its own.
- **Success criteria:** goes from "unfamiliar asset" to "confident
  diagnosis" using only what's in the app; the generated report is
  professional enough to hand directly to the end customer with no manual
  formatting.

---

## 5. Problems Being Solved

1. **Manuals are fragmented and manufacturer-specific.** Technicians
   currently carry paper manuals or hunt across manufacturer websites/PDFs
   in the field. There's no single place to look up a fault code across
   VFD, PLC, and HMI equipment from different manufacturers.
2. **Connectivity at industrial sites is unreliable.** Plant floors,
   basements, and remote sites frequently have no signal. Tools that require
   a live connection are unusable exactly when they're needed most.
3. **Commissioning is inconsistent and undocumented.** Without a
   standardized, step-by-step procedure tied to the specific equipment
   model, commissioning quality depends on individual technician memory, and
   there's no record of what was actually set.
4. **Service history disappears or gets overwritten.** Paper reports get
   lost; digital ones get edited in place, so there's no reliable answer to
   "what did we hand the customer on this date" months or years later.
5. **No single source of truth across a growing company.** As a company adds
   technicians, customers, and sites, there's no shared, structured record
   of which assets exist, what's been done to them, and who did it.

---

## 6. Non-Goals

Industrial Field Assistant is not, and MVP will not attempt to be, any of
the following:

- **ERP** — no general business/resource planning
- **Accounting** — no invoicing, billing, or financial ledgers
- **Payroll**
- **PLC programming software** — this is a reference/reporting tool, not a
  ladder logic or IEC 61131-3 development environment
- **SCADA replacement** — no live process monitoring/control
- **CAD package** — no drawing or schematic authoring
- **Enterprise inventory management** — no parts stock/ordering system
- **Scheduling/dispatch software** — no job assignment or calendar system
  (see §8, Out-of-Scope, and §3, Access Model)

---

## 7. MVP Feature List

Scoped to what the architecture doc's schema directly supports for v1
(§4–§8 of app-architecture-design.md).

- **Auth & company onboarding** — Supabase email/password auth; first user
  creates a company and becomes its Owner; Owner/Admin can invite additional
  users with a role.
- **Customer & site management** — CRUD for `customers` and `sites`.
- **Asset management** — CRUD for `assets`, each linked to a
  `customer` → `site` and an `equipment_model` (which resolves manufacturer).
- **Manual viewing** — browse manuals by equipment model, view the current
  manual PDF (`manuals.is_current`).
- **Troubleshooting / fault lookup** — search/browse `faults` by code or
  equipment model; view causes, recommended actions, safety warning level,
  related parameters, and manual page references.
- **Parameter reference** — view `parameters` for an equipment model
  (adjustable range, factory default, unit, page reference).
- **Commissioning workflow** — select a `commissioning_procedure` for an
  asset's equipment model, work through `commissioning_steps`
  (facility/field/optional phases), record set values against factory
  defaults.
- **Service reports (draft)** — create a `service_report` against an asset,
  attach `report_step_values`, `report_measurements`, `photos`, and `notes`.
- **Report finalization & PDF generation** — generate an immutable
  `report_version` using a single, professional v1 report template (see
  *PDF Report Template* below); regenerating after edits creates a new
  version, never overwrites one.
- **Report history** — view all versions of a report; retrieve any prior
  PDF exactly as it was generated.
- **Asset Timeline** — every asset has one chronological view aggregating
  everything that's happened to it. This is a core MVP feature — see §12.
- **Request Manufacturer / Model** — any user can submit a request to add a
  new manufacturer or equipment model to the shared catalog: manufacturer
  name, model, an optional manual upload, and free-text notes. Requests are
  reviewed and fulfilled by the platform team outside the app. MVP ships
  the submission form only — **no in-app admin/review UI**.
- **Repair history** — log entries tied to an asset, optionally linked to
  the report that produced them (surfaces in the Asset Timeline).
- **Offline-first operation** — all of the above work with no connectivity;
  writes queue in `sync_outbox` and sync when connectivity returns, per the
  conflict rules in app-architecture-design.md §7.
- **Basic company/user administration** — Owner/Admin can view and manage
  company users and their roles. Every authenticated user in a company can
  access all of that company's data in MVP (see §3, Access Model) — there is
  no per-user restriction.

### PDF Report Template (v1)

MVP ships **one** professional report template, used by every company and
every customer — no per-customer branding or template variation. Required
sections:

- Company logo
- Customer
- Site
- Asset
- Technician
- Date & time
- Pass / Fail
- Measurements
- Photos
- Notes
- Signature placeholder
- Revision number

---

## 8. Out-of-Scope Features (MVP)

Explicitly deferred:

- **Technician assignment / dispatch / job scheduling.** Every authenticated
  company user can see all company data in MVP (§3); assignment-based
  restriction is Phase 2+ (see §15, Future Ideas).
- **Admin review UI for manufacturer/model requests.** Requests are handled
  by the platform team outside the app in MVP.
- **Customer-specific PDF report templates.** MVP ships one template for
  all companies and customers.
- AI-assisted troubleshooting (suggested causes/actions beyond static
  lookup)
- Camera-based OCR (e.g. scanning a nameplate to auto-fill asset data)
- Barcode/QR scanning for asset identification
- Real-time, multi-user co-editing of the same report simultaneously online
- Optional PIN unlock (additive convenience layer, no schema impact, but not
  needed for a usable v1)
- Inventory management (parts stock, ordering)
- Calibration records as a dedicated module (thermal/megger test capture in
  MVP happens via generic notes/photos on the Asset Timeline — see §12)
- Preventative maintenance scheduling/reminders
- Billing/subscription management UI (the `subscription_tier` column exists
  on `companies` for future use, but no in-app billing flow ships in MVP)
- Customer/site-facing accounts or portals
- Multi-language support
- Push notifications
- Fine-grained per-resource `permissions` UI (the table exists in the schema;
  MVP relies on the three coarse roles only)

---

## 9. User Journeys

### 9.1 Offline fault troubleshooting (primary journey)

Technician arrives on-site with no signal → opens the app → navigates
Customer → Site → Asset (already cached locally from a prior sync, or looked
up by tag/serial number via search) → opens **Troubleshooting** on that
asset → searches or browses the fault/alarm code shown on the equipment →
views cause(s), recommended action(s), safety warning level, and related
parameters → follows a manual page reference if needed → logs a note and/or
photo against the asset or an in-progress report → resolves the issue → all
writes queue locally → syncs automatically once connectivity returns → the
event appears on the asset's Timeline.

### 9.2 Commissioning a new asset

Technician installs new equipment → creates a new `asset` under the correct
customer/site, linked to the right `equipment_model` → starts a new
`service_report` (type: commissioning) → selects the equipment model's
current `commissioning_procedure` → works through steps in order
(facility → field → optional), entering set values and notes per step,
comparing against factory defaults shown inline → completes all required
steps → finalizes the report → a `report_version` (PDF, v1 template) is
generated and handed off/exported → the commissioning event appears on the
asset's Timeline.

### 9.3 Reviewing and retrieving historical reports

Months later, a dispute or audit requires proof of what was commissioned →
Admin/Owner opens the asset's Timeline or report history → selects the
report → sees all `report_versions` (each with a generated date) → opens the
specific version in question → sees the exact frozen snapshot from that
date, unaffected by any parameter or fault text updates since, and
unaffected by any later edits to the underlying `report_step_values`.

### 9.4 Company/team onboarding

Company signs up → first user becomes Owner → Owner sets company profile →
Owner or Admin adds customers and their sites → adds known assets at each
site → invites technicians (Admin or Technician role) → technicians log in
on their own devices and see all of the company's customers/sites/assets,
scoped by `company_id` (no per-user restriction in MVP).

### 9.5 Routine maintenance visit

Technician selects an existing asset → starts a `service_report` (type:
maintenance) → logs measurements and notes, attaches photos → optionally
logs a `repair_history` entry if parts were replaced → finalizes report →
PDF generated and versioned as in 9.3 → all of it appears on the asset's
Timeline in chronological order alongside everything that came before it.

### 9.6 Requesting a new manufacturer/model

Technician goes to add a new asset and can't find its manufacturer or model
in the catalog → opens **Request Manufacturer / Model** → submits
manufacturer name, model, an optional manual file, and notes describing why
it's needed → request is queued for the platform team to review and add to
the shared catalog outside the app → technician is notified (or checks back
later) once the model is available to select.

---

## 10. Screen List

Grouped by the `features/` modules in the architecture doc's folder
structure.

**Auth** (`features/auth`)
- Sign in
- Company sign-up / create account
- Forgot / reset password

**Home**
- Dashboard — recent/assigned reports, quick asset search, sync status

**Customers & Sites** (`features/customers-sites`)
- Customer list
- Customer detail (its sites)
- Site detail (its assets)
- Add/edit customer
- Add/edit site

**Assets** (`features/assets`)
- Asset list (filterable by customer/site, searchable by tag/serial)
- Asset detail — **Timeline is the default view** (§12), with tabs into
  Manual / Troubleshooting / Commissioning / Reports
- Add/edit asset
- Request manufacturer/model (reachable from add-asset flow when a model
  isn't found, and from Settings)

**Manual** (`features/manual`)
- Manual list for an equipment model
- Manual PDF viewer

**Troubleshooting** (`features/troubleshooting`)
- Fault/alarm search & list (by equipment model)
- Fault detail (causes, actions, safety level, related parameters, manual
  references)
- Parameter reference list/detail

**Commissioning** (`features/commissioning`)
- Procedure selector (by equipment model)
- Step checklist (phase-grouped: facility / field / optional)
- Step detail (set value entry vs. factory default, notes)

**Reports** (`features/reports`)
- Report list (by asset, or company-wide for Admin/Owner)
- Report editor (draft: step values, measurements, photos, notes)
- Report review / finalize
- Report version history
- Report version PDF viewer (v1 template)

**Settings** (`features/settings`)
- Company profile
- User management (invite, edit role, deactivate)
- App/sync settings (offline queue status, last synced, account)

**Shared/cross-cutting UI**
- Photo capture/attach (modal, invoked from Asset/Report screens)
- Note composer (modal, invoked from Asset/Report screens)
- Global sync status indicator (persistent, not a standalone screen)

---

## 11. Navigation Map

```
Auth stack (unauthenticated)
  Sign in ──> Company sign-up
  Sign in ──> Forgot password

Main app (authenticated, tab/drawer root)
├─ Home (Dashboard)
│
├─ Customers
│   └─ Customer detail
│       └─ Site detail
│           └─ Asset detail (Timeline — default view) ──┬─ Manual tab
│                                                        ├─ Troubleshooting tab ──> Fault detail
│                                                        ├─ Commissioning tab ──> Step checklist ──> Step detail
│                                                        └─ Reports tab ──> Report editor ──> Report review
│                                                                             └─ Report version history ──> PDF viewer
│
├─ Reports (company-wide list, Admin/Owner)
│   └─ Report editor / Report version history (same screens as above)
│
└─ Settings
    ├─ Company profile
    ├─ User management
    ├─ App/sync settings
    └─ Request manufacturer/model

Modals (reachable from Asset detail / Report editor):
  Photo capture/attach, Note composer
```

Asset detail is the hub: manuals, troubleshooting, commissioning, reports,
and repair history are all scoped to a specific asset and reached from
there. The **Timeline is what a technician sees first** on opening an
asset — it is one of the app's primary navigation experiences, not a
secondary tab (§12).

---

## 12. Asset Timeline

The Asset Timeline is a **core feature**, not a report byproduct. Every
asset maintains a single, chronological record of everything that has ever
happened to it, so a technician (or manager) can answer "what's the story
on this asset" without hunting across separate screens or calling whoever
last touched it.

**Entry types (MVP and near-term):**

- Installation
- Faults (surfaced from finalized reports referencing `faults`)
- Repairs (`repair_history`)
- Parameter changes (`revisions` on `report_step_values` / parameter edits)
- Firmware updates
- Commissioning reports (`report_versions`)
- Thermal inspections
- Megger tests
- Photos
- Notes

**MVP scope note:** installation, faults (via reports), repairs,
commissioning reports, photos, and notes are directly backed by existing
schema entities (`assets.install_date`, `service_reports`/`faults`,
`repair_history`, `report_versions`, `photos`, `notes`) and ship in MVP as
timeline entries. **Firmware updates, thermal inspections, and megger
tests** are not yet distinct, structured entities in
app-architecture-design.md — in MVP they are captured as tagged notes/photos
on the timeline; giving them first-class structured fields (e.g. a
`firmware_version` history, or measurement schemas specific to thermal/megger
readings) is a natural near-term schema addition once real usage shows what
structure technicians actually need.

**Why this matters:** the Timeline is what turns "a database of reports" into
"the story of an asset." It's also what makes the Maintenance Manager and
Instrumentation Technician personas' core success criteria possible — seeing
everything that's happened to a piece of equipment in one place, in order,
without reassembling it from memory or separate report PDFs.

---

## 13. Release Roadmap

Phased so each phase ships something usable standalone; sync/offline is
deliberately last since it's a cross-cutting concern best built against a
stable set of features rather than in parallel with them.

| Phase | Scope | Depends on |
|---|---|---|
| **Phase 0 — Foundations** *(current)* | Architecture + PRD finalized, repo scaffolding, branching model | — |
| **Phase 1 — Identity & structure** | Auth, company onboarding, user roles; customers/sites/assets CRUD; manufacturer/equipment-model catalog (seeded, read-only); Request Manufacturer/Model submission form; Timeline scaffold (installation event only) | Phase 0 |
| **Phase 2 — Reference content** | Manual viewer; troubleshooting/fault lookup; parameter reference | Phase 1 (needs assets + catalog) |
| **Phase 3 — Commissioning** | Procedure selection, step checklist, set-value entry | Phase 1 (needs assets + catalog) |
| **Phase 4 — Reporting** | Service report drafts (step values, measurements, photos, notes); finalize → immutable `report_versions` + v1 PDF template; report history; Timeline fully populated (faults, repairs, commissioning reports, photos, notes) | Phases 2 & 3 (reports reference both) |
| **Phase 5 — Offline & sync** | Local-first storage, `sync_outbox`, conflict resolution per §7, repair history | Phases 1–4 (syncs the entities they created) |
| **Phase 6 — Hardening & pilot** | RLS policy testing, performance pass on offline storage, pilot with 1–2 real companies, bug fixing | Phase 5 |

Technician assignments, fine-grained permissions, and dispatch/scheduling
are explicitly **post-MVP** — see §15, Future Ideas. They are not assigned a
phase number here since they depend on real pilot feedback (§13, Phase 6)
about whether coarse company-wide access is actually insufficient in
practice.

---

## 14. Success Criteria

- A technician can complete an entire commissioning job — asset creation
  through finalized PDF — with zero connectivity, and have it sync correctly
  once back online, with no data loss and no duplicate/colliding records.
- Retrieving any `report_version` always reproduces the exact snapshot from
  its `generated_at` time, even after the underlying catalog or report data
  has since changed (verified by an explicit test: edit data, re-open an old
  version, confirm it's unchanged).
- Multi-tenant isolation holds: a user from Company A can never read or write
  Company B's data (verified via RLS policy tests, not just app-level
  filtering).
- Opening any asset's Timeline surfaces installation, reports, repairs,
  photos, and notes in correct chronological order with no missing entries.
- Generated report PDFs consistently include all required v1 template
  sections (logo, customer, site, asset, technician, date/time, pass/fail,
  measurements, photos, notes, signature placeholder, revision number).
- A user can submit a manufacturer/model request without needing developer
  intervention to file it.
- Pilot technicians report finding a fault's cause/action faster via the app
  than their prior paper/PDF workflow (qualitative feedback target, gathered
  during Phase 6 pilot).
- No hard deletes occur in production data — an audit pass over `deleted_at`
  usage and `revisions` confirms the soft-delete/immutability guarantees in
  app-architecture-design.md §1 are actually upheld by the implementation,
  not just the schema.
- At least one pilot company completes a full real-world cycle (onboarding →
  several real service reports → report retrieval) without needing
  engineering intervention.

---

## 15. Future Ideas

Beyond MVP, purely additive (per app-architecture-design.md §10) — no
schema changes required to the tables defined in this version of the
architecture, beyond what's already flagged in §12 for the Asset Timeline:

- Technician assignment, dispatch/scheduling, and fine-grained per-resource
  permissions (the `permissions` table already exists in the schema, ahead
  of a UI for it)
- Admin review dashboard for manufacturer/model requests (in-app, replacing
  the outside-the-app process used in MVP)
- Structured thermal inspection and megger test capture (first-class Asset
  Timeline entry types with their own fields, rather than tagged notes/photos)
- Customer-specific/branded PDF report templates
- AI-assisted troubleshooting (suggest likely causes from symptoms/history)
- Camera OCR (nameplate scanning to auto-fill asset/model data)
- Barcode/QR scanning for fast asset lookup
- Real-time multi-user co-editing of a single report
- Optional PIN unlock for quick re-entry on an already-authenticated device
- Inventory management (parts stock/ordering)
- Work orders and technician scheduling/dispatch
- Calibration records as a dedicated module
- Preventative maintenance scheduling and reminders
- In-app billing/subscription management
- Customer-facing portal (read-only report/history access for the customer)
- Multi-language support
- Push notifications (job assigned, report due, sync conflicts needing
  review)
