# EGMS Admin — page-by-page upgrade plan

**You:** use [`docs/DOC_TO_PAGE.md`](docs/DOC_TO_PAGE.md) + **`Sync wave`** / **`Work doc …`** / **`Go`** — see [`docs/WORKFLOW.md`](docs/WORKFLOW.md). You do **not** need page numbers below.

**Agent:** this file is the **sidebar order** and internal **page NN** log. Map user’s doc → page block via DOC_TO_PAGE. **`Go`** = implement that block (or routes named in brief).

**Agile:** one page = one iteration; each iteration delivers **Align + Refactor (in scope) + Polish** together unless you narrow the confirm — see [`AGILE_DELIVERY.md`](docs/AGILE_DELIVERY.md).

---

## Workflow

| Step | Who | Action |
| --- | --- | --- |
| 1 | Agent | **Brief page NN** per [`WORKFLOW.md`](docs/WORKFLOW.md) (≤12 bullets). Read `CURRENT` folder + this page’s block only. |
| 2 | You | **`Go`** (or legacy **`Confirm page NN`**). Optional: **`— align only`**. |
| 3 | Agent | **One WIP:** implement confirmed tracks for that page only (no cross-page refactors). |
| 4 | Both | **DoD:** Done checklist below once; log Effective docs + slice mode in **Confirmation log**. |

**Status:** `Pending` · `Confirmed` · `Done` · `Skipped` — only **one** page should be `Confirmed` at a time.

**Portal:** super_admin only · home API **`GET /dashboard/admin`** · reads `lib/query`, writes `lib/api` + mutations.

**Every page targets:** correct API shape · faster server loads · tokens/`PageHeader`/grid alignment · responsive through `--bp-*` breakpoints (see DEV_CHECKLIST §3).

---

## Agent brief (page NN only)

[`WORKFLOW.md`](docs/WORKFLOW.md) template · [`CURRENT.md`](docs/CURRENT.md) folder · [CONTRACT_INDEX](docs/CONTRACT_INDEX.md) topic map · page block below.

---

## Plan index (sidebar order)

| Page | Route | Nav key | Status |
| --- | --- | --- | --- |
| 00 | *(shell)* | — | Pending |
| 01 | `/` | `nav.overview` | Pending |
| 02 | `/organizations` | `nav.organizations` | Pending |
| 03 | `/facilities` | `nav.facilities` | Pending |
| 04 | `/catalog` | `nav.products` | Pending |
| 05 | `/licenses` | `nav.licenses` | Pending |
| 06 | `/stamps/orders` | `nav.stampOrders` | Pending |
| 07 | `/designer` | `nav.capDesigner` | Pending |
| 08 | `/stamps/batches` | `nav.uidBatches` | Pending |
| 09 | `/stamps/dot-code` | `nav.dotCode` | Pending |
| 10 | `/inventory` | `nav.inventory` | Pending |
| 11 | `/payments` | `nav.payments` | Pending |
| 12 | `/stamp-reconciliations` | `nav.stampVariance` | Pending |
| 13 | `/distribution` | `nav.distribution` | Pending |
| 14 | `/operations` | `nav.lineOperations` | Pending |
| 15 | `/schedules` | `nav.schedules` | Pending |
| 16 | `/shipments` | `nav.shipments` | Pending |
| 17 | `/devices` | `nav.factoryDevices` | Pending |
| 18 | `/edge` | `nav.edgeGateways` | Pending |
| 19 | `/integrations` | `nav.integrations` | Pending |
| 20 | `/uid-policies` | `nav.uidPolicies` | Pending |
| 21 | `/compliance/alerts` | `nav.alerts` | Pending |
| 22 | `/compliance/cases` | `nav.cases` | Pending |
| 23 | `/compliance/reports` | `nav.suspiciousReports` | Pending |
| 24 | `/broadcasts` | `nav.broadcasts` | Pending |
| 25 | `/notifications/ops` | `nav.notificationOps` | Pending |
| 26 | `/verification/analytics` | `nav.scanAnalytics` | Pending |
| 27 | `/compliance-rules` | `nav.complianceRules` | Pending |
| 28 | `/inspection-templates` | `nav.inspectionTemplates` | Pending |
| 29 | `/reference/regions` | `nav.regions` | Pending |
| 30 | `/reference/zones` | `nav.zones` | Pending |
| 31 | `/reference/woredas` | `nav.woredas` | Pending |
| 32 | `/reference/kebeles` | `nav.kebeles` | Pending |
| 33 | `/reference/languages` | `nav.languages` | Pending |
| 34 | `/reference/units` | `nav.units` | Pending |
| 35 | `/reference/categories` | `nav.categories` | Pending |
| 36 | `/reference/marking-types` | `nav.markingTypes` | Pending |
| 37 | `/reference/ports` | `nav.ports` | Pending |
| 38 | `/excise-tariffs` | `nav.exciseTariffs` | Pending |
| 39 | `/users` | `nav.users` | Pending |
| 40 | `/roles` | `nav.roles` | Pending |
| 41 | `/audit` | `nav.audit` | Pending |
| 42 | `/system-config` | `nav.systemConfig` | Pending |
| 43 | `/feature-flags` | `nav.featureFlags` | Pending |
| 44 | `/providers` | `nav.providers` | Pending |
| 45 | `/workflows` | `nav.workflows` | Pending |
| 46 | `/templates` | `nav.templates` | Pending |
| 47 | `/jobs` | `nav.jobs` | Pending |
| 48 | `/issuance` | `nav.issuance` | Pending |

**Not in sidebar** (plan later if you want): `/production`, `/reports`, `/onboarding`, `/notifications/preferences`, `/verification/risk`, `/uid-batches`, legacy `/categories`.

---

## Page plans

Each **API** row is a **hint** only. Step 1 uses **CONTRACT_INDEX** Effective paths + L2/L3.

**Track C (UI polish) applies to every page** — including **responsive** at `--bp-*` breakpoints. Page blocks below describe domain **Look** / **Approach**; the shared polish bar is mandatory even when a page table is short (Scope + Business + API only).

---

## Track C — UI polish (every page, including responsive)

Part of **Polish (C)** on each **`Confirm page NN`** (full slice or **`— polish only`**). Full rules: [`DEV_CHECKLIST.md`](docs/DEV_CHECKLIST.md) §1–4, §6–7 · [`UIUPGRADE.md`](docs/UIUPGRADE.md) · tokens in [`app/globals.css`](../app/globals.css) (`--bp-*`, `--touch`).

### Responsive (required on every page)

Verify **this route’s** UI at each range (resize or DevTools — not a single fixed width):

| Range | Media | Pass criteria for this page |
| --- | --- | --- |
| Phone | `max-width: var(--bp-phone-max)` | No page-level horizontal scroll; primary actions reachable; tables/grids in `.table-scroll` or stacked layout; `PageHeader` actions wrap |
| Narrow phone | `max-width: var(--bp-narrow-max)` | No clipped chrome; critical title/control still visible |
| Tablet+ | `min-width: var(--bp-tablet-min)` | Shell/detail layouts match design (aside visible where used); toolbars use horizontal space without overflow |
| Wide | `min-width: var(--bp-content-min)` | Multi-column `DetailFieldGrid` / metric strips where the page defines columns |

- [ ] No new raw `px` breakpoints in page CSS — use `--bp-*`, existing globals, or Tailwind `sm:`/`md:`/`lg:` (48rem = `md`).
- [ ] Controls on phone layouts meet `--touch` (`.btn`, `.field`).
- [ ] Nav to this page works from **drawer** below `--bp-tablet-min` (shell is Page 00; other pages still must not assume sidebar-only).

### Visual & i18n (same slice)

- [ ] Tokens only — no hex/zinc in touched TSX; `PageHeader` / list / detail patterns per UIUPGRADE.
- [ ] New chrome strings EN + AM; bilingual entity fields unchanged or improved.
- [ ] Primary data: `PageFailure` / `notFound`; secondary widgets: `SectionFailure`; loading via route `loading.tsx` or `Suspense`.

### By page shape (add to brief + DoD)

| Shape | Pages (examples) | Extra responsive polish |
| --- | --- | --- |
| **Shell** | 00 | Drawer, header grid areas, org/locale switchers at phone/tablet |
| **Dashboard** | 01 | Metric strips wrap; charts/tabs usable on phone; no clipped hero |
| **List** | Most even routes | Grid toolbar wraps; create/edit modal full-width on phone; filters stack |
| **Detail** | `*/[id]`, members, nested tabs | `DetailLayout`: main column first on phone; aside below or collapsible; nested grids scroll |
| **Reference** | 29–37 | Simple list/detail; modal forms; geography bilingual selects |
| **Special** | 07 designer, 09 dot-code, 14 ops board | Follow existing surface; no horizontal overflow; toolbars wrap |

Log responsive issues fixed in the **Confirmation log** Notes column when non-obvious.

**Cross-portal components:** when polish introduces or changes a primitive tax/org will reuse, open a PR in standalone **`egms-design-system`** ([blueprint](docs/design-system-standalone-blueprint.md)), release `@egms/*`, bump the dependency in the same or follow-up admin PR — do not copy components to other app repos.

---

### Page 00 — App shell

| | |
| --- | --- |
| **Scope** | `(app)/layout.tsx`, `AppShell`, `NavMenu`, header (locale, org scope), `loading.tsx` |
| **Business** | Stable chrome for every task; fast navigation; super_admin sees correct menu only. |
| **API** | `/auth/me` session; shell data only from real endpoints (`lib/app-shell-data.ts`). |
| **Speed** | Parallel shell fetches; defer non-critical data; avoid layout waterfalls. |
| **Look** | Header/grid alignment; active trail matches `currentNavHref`. |
| **Responsive** | **Track C shell row:** phone header grid, drawer nav, org/locale at `--bp-phone-max` / narrow. |
| **Approach** | Trim nav flags irrelevant to super_admin; audit padding vs design tokens; Suspense for shell slots. |

---

### Page 01 — Overview `/`

| | |
| --- | --- |
| **Scope** | List: `/`. Data: `GET /dashboard/admin`, admin analytics trends, health. |
| **Business** | National platform snapshot — users, orgs, UID policies, stamp inventory, failed batches, audit — not tax queues. |
| **API** | Doc `09-dashboards.md` (**admin** payload only). |
| **Speed** | Parallel `query` + trends; no extra dashboard endpoints. |
| **Look** | Hero + metric strips aligned. |
| **Responsive** | **Track C dashboard row:** strips/charts/tabs at phone + tablet + desktop. |
| **Approach** | 1:1 widgets to JSON keys; remove misleading generic metrics; tighten spacing in `DashboardLomeAdmin`. |

---

### Page 02 — Organizations `/organizations`

| | |
| --- | --- |
| **Scope** | `/organizations`, `/organizations/[id]`, members, KYC actions |
| **Business** | Operator registry lifecycle (verify, suspend, KYC) for platform oversight. |
| **API** | `lib/api/organizations.ts` ↔ OpenAPI org + KYC routes. |
| **Speed** | Server pagination; no full-table fetch. |
| **Look** | List columns aligned; detail `DetailLayout` + workflow aside. |
| **Approach** | Cross-check status buttons vs backend; org scope filter if list is national. |

---

### Page 03 — Facilities `/facilities`

| | |
| --- | --- |
| **Scope** | `/facilities`, `/facilities/[id]`, `/facilities/.../production-lines/...`, runs |
| **Business** | Sites and lines — prerequisite for print pools, devices, edge. |
| **API** | Facilities + production-lines; doc 17 prerequisites (`ACTIVE`, `commissionedAt`). |
| **Speed** | Paginate lists; lazy-load heavy line/run panels. |
| **Look** | Bilingual names; clear line status on facility detail. |
| **Approach** | Surface printer attach + profile state; link to Page 17/18 where relevant. |

---

### Page 04 — Products `/catalog`

| | |
| --- | --- |
| **Scope** | `/catalog`, `/catalog/[id]`, variants, packaging |
| **Business** | Product catalog oversight (bilingual product data). |
| **API** | `lib/api/products.ts` |
| **Speed** | Paginated catalog; avoid loading all products for dropdowns on this page. |
| **Look** | `BilingualField` on forms; grid column alignment. |
| **Approach** | Match approval states to API; standard list shell. |

---

### Page 05 — Licenses `/licenses`

| | |
| --- | --- |
| **Scope** | `/licenses`, `/licenses/[id]`, `/licenses/applications/[id]` |
| **Business** | License and application review visibility. |
| **API** | License + application endpoints. |
| **Speed** | Paginate; parallel detail fetches. |
| **Look** | Status badges; clear application vs issued license views. |
| **Approach** | Remove actions API returns 403 for. |

---

### Page 06 — Stamp orders `/stamps/orders`

| | |
| --- | --- |
| **Scope** | `/stamps/orders`, `/stamps/orders/[orderId]`, related stamp item/batch routes |
| **Business** | Stamp order pipeline (submit, review, approve). |
| **API** | Stamp order workflows in `lib/api/stamps.ts` |
| **Speed** | Paginate orders; batch detail loads on demand. |
| **Look** | Order detail sections ordered by workflow step. |
| **Approach** | Align review actions with `stampOrderActions` + gateway. |

---

### Page 07 — Cap designer `/designer`

| | |
| --- | --- |
| **Scope** | `/designer` (client-heavy) |
| **Business** | Cap/sticker artwork for stamp physical design. |
| **API** | Uploads / storage per backend. |
| **Speed** | Client-only canvas; dynamic import; no blocking RSC on canvas. |
| **Look** | Toolbar wraps; usable on narrow width. |
| **Approach** | Profile bundle; defer non-critical assets. |

---

### Page 08 — UID batches `/stamps/batches`

| | |
| --- | --- |
| **Scope** | `/stamps/batches`, `/stamps/batches/[batchId]`, print pool panel, `/uid-batches/*` if linked |
| **Business** | UID generation batches; print pool (doc 17); reconciliation. |
| **API** | Batch + `GET .../print-reconciliation`, print pool POSTs |
| **Speed** | Reconciliation query isolated; don’t block whole page. |
| **Look** | Print pool block aligned with reconciliation metrics. |
| **Approach** | Verify pool actions vs permissions; link to Page 17 monitor. |

---

### Page 09 — DOT code `/stamps/dot-code`

| | |
| --- | --- |
| **Scope** | `/stamps/dot-code` |
| **Business** | DOT mark preview/generation admin. |
| **API** | Stamps/UID dot endpoints. |
| **Speed** | Minimize round-trips for preview. |
| **Look** | Form + preview alignment. |
| **Approach** | Cross-check with `05-stamps-and-uid` / STAMPS docs. |

---

### Page 10 — Inventory `/inventory`

| | |
| --- | --- |
| **Scope** | `/inventory`, `/inventory/[id]` |
| **Business** | Stamp stock; lifecycle transitions. |
| **API** | Stamp list + `/stamps/affix`, `/stamps/activate`, etc. |
| **Rules** | **No affix/activate for `PULLED`** (doc 17). |
| **Speed** | Filtered/paginated stamp list. |
| **Look** | Grid + detail lifecycle aside consistent. |
| **Approach** | Verify `StampLifecyclePanel` + bulk ops; status filters match API. |

---

### Page 11 — Payments `/payments`

| | |
| --- | --- |
| **Scope** | `/payments`, `/payments/[id]` |
| **Business** | Stamp billing / payment records (when enabled). |
| **API** | Payments API. |
| **Speed** | Paginate. |
| **Look** | Header + grid alignment. |
| **Approach** | Hide/disable when feature not on backend. |

---

### Page 12 — Stamp reconciliations `/stamp-reconciliations`

| | |
| --- | --- |
| **Scope** | `/stamp-reconciliations`, `/stamp-reconciliations/[id]` |
| **Business** | Variance reconciliation between expected and actual stamp usage. |
| **API** | Reconciliation endpoints. |
| **Speed** | Paginate list. |
| **Look** | Detail facts grid aligned. |
| **Approach** | Match fields to DTO; no invented variance columns. |

---

### Page 13 — Distribution `/distribution`

| | |
| --- | --- |
| **Scope** | `/distribution`, `/distribution/[id]` |
| **Business** | Distribution partners (not warehouse org type). |
| **API** | Distribution partners CRUD. |
| **Speed** | Paginate. |
| **Look** | Bilingual partner names. |
| **Approach** | Standard list/detail pattern. |

---

### Page 14 — Line operations `/operations`

| | |
| --- | --- |
| **Scope** | `/operations`, `/operations/[lineId]` |
| **Business** | Production line operational board. |
| **API** | Production board API. |
| **Speed** | Avoid over-fetching facilities/products for board. |
| **Look** | Board rows aligned; mobile scroll. |
| **Approach** | Cross-check operational statuses with backend. |

---

### Page 15 — Schedules `/schedules`

| | |
| --- | --- |
| **Scope** | `/schedules`, CIP/changeover detail routes |
| **Business** | CIP and changeover scheduling. |
| **API** | Schedule endpoints. |
| **Speed** | Paginate schedule lists. |
| **Look** | List + detail consistency. |
| **Approach** | Confirm super_admin nav visibility (`scheduleOnly`). |

---

### Page 16 — Shipments `/shipments`

| | |
| --- | --- |
| **Scope** | `/shipments`, entities, loads detail |
| **Business** | Traceability — pack, seal, dispatch, receive. |
| **API** | Shipments / trace APIs. |
| **Speed** | Paginate; parallel detail loads. |
| **Look** | Trace timeline alignment. |
| **Approach** | Match shipment state machine to API. |

---

### Page 17 — Factory devices `/devices`

| | |
| --- | --- |
| **Scope** | `/devices`, `/devices/[id]` |
| **Business** | Device monitor (doc 24): presence, print stats, register LINE/HANDHELD printers. |
| **API** | `GET /devices/monitor`, `POST /admin/devices`, reclassify, physical profiles |
| **Speed** | Filter query params; fallback path only if 404. |
| **Look** | Filter bar grid; printer vs non-printer detail sections. |
| **Approach** | Re-verify monitor payload fields vs UI columns. |

---

### Page 18 — Edge `/edge`

| | |
| --- | --- |
| **Scope** | `/edge`, `/edge/gateways/[id]`, `/edge/devices/[id]` |
| **Business** | Gateways + fleet devices (doc 19); not printers; no offline mark pull. |
| **API** | Edge gateway/device admin routes |
| **Speed** | Scope by org; parallel gateway + device lists. |
| **Look** | Register form alignment; link to Page 17. |
| **Approach** | CAMERA + productionLineId on register; one-time key UX. |

---

### Page 19 — Integrations `/integrations`

| | |
| --- | --- |
| **Scope** | `/integrations`, `/integrations/[id]` |
| **Business** | Outbound integration request log (ERP echo vs HTTP). |
| **API** | `GET /admin/integration-requests` |
| **Speed** | Single list fetch; detail from row or by id. |
| **Look** | Grid columns; echo hint on SUCCESS. |
| **Approach** | No “send to SIGTAS”; tie copy to doc 19. |

---

### Page 20 — UID policies `/uid-policies`

| | |
| --- | --- |
| **Scope** | `/uid-policies`, `/uid-policies/[id]`, components, `/uid-policies/new` |
| **Business** | UID serialization policy lifecycle. |
| **API** | `/admin/uid-policies/*` |
| **Speed** | Paginate policies list. |
| **Look** | Phase steps clear on detail. |
| **Approach** | Align `UidPolicyActions` with backend states only. |

---

### Page 21 — Compliance alerts `/compliance/alerts`

| | |
| --- | --- |
| **Scope** | `/compliance/alerts`, `/compliance/alerts/[id]` |
| **Business** | Alert triage (ack, escalate). |
| **API** | Compliance alerts API. |
| **Speed** | Paginate + status filter query. |
| **Look** | Queue-style list alignment. |
| **Approach** | Match alert workflow to OpenAPI. |

---

### Page 22 — Compliance cases `/compliance/cases`

| | |
| --- | --- |
| **Scope** | `/compliance/cases`, `/compliance/cases/[id]` |
| **Business** | Investigations / enforcement cases. |
| **API** | Cases API + status filter. |
| **Speed** | Paginate. |
| **Look** | Detail workflow aside. |
| **Approach** | Officer vs admin views N/A here (super_admin only portal). |

---

### Page 23 — Compliance reports `/compliance/reports`

| | |
| --- | --- |
| **Scope** | `/compliance/reports`, `/compliance/reports/[id]` |
| **Business** | Suspicious / citizen reports inbox. |
| **API** | Suspicious reports list. |
| **Speed** | Paginate; default status filter documented. |
| **Look** | Grid alignment. |
| **Approach** | Cross-check status values. |

---

### Page 24 — Broadcasts `/broadcasts`

| | |
| --- | --- |
| **Scope** | `/broadcasts`, `/broadcasts/[id]` |
| **Business** | Mass notification broadcasts. |
| **API** | Broadcast endpoints. |
| **Speed** | Paginate. |
| **Look** | Create form alignment. |
| **Approach** | Permission gate for super_admin. |

---

### Page 25 — Notification ops `/notifications/ops`

| | |
| --- | --- |
| **Scope** | `/notifications/ops` |
| **Business** | Notification pipeline health (queued/failed). |
| **API** | Admin notification metrics. |
| **Speed** | Single metrics fetch. |
| **Look** | Metrics cards aligned. |
| **Approach** | Match metric keys to API. |

---

### Page 26 — Verification analytics `/verification/analytics`

| | |
| --- | --- |
| **Scope** | `/verification/analytics` |
| **Business** | Scan volume / verification analytics. |
| **API** | Verification analytics endpoints. |
| **Speed** | Chart data parallel load. |
| **Look** | Charts responsive. |
| **Approach** | Cross-check metric definitions with backend. |

---

### Page 27 — Compliance rules `/compliance-rules`

| | |
| --- | --- |
| **Scope** | `/compliance-rules`, `/compliance-rules/[code]` |
| **Business** | Configurable compliance rules. |
| **API** | Admin compliance rules. |
| **Speed** | Paginate list. |
| **Look** | Detail form alignment. |
| **Approach** | `requireAdminPage` pattern consistent. |

---

### Page 28 — Inspection templates `/inspection-templates`

| | |
| --- | --- |
| **Scope** | `/inspection-templates` |
| **Business** | Inspection type templates. |
| **API** | Inspection templates CRUD. |
| **Speed** | Paginate. |
| **Look** | Grid columns. |
| **Approach** | Bilingual fields where API supports EN/AM. |

---

### Page 29 — Regions `/reference/regions`

| | |
| --- | --- |
| **Scope** | `/reference/regions`, `/reference/[resource]/[id]` pattern |
| **Business** | Geography — regions (public read + admin maintain). |
| **API** | Admin reference `regions` |
| **Speed** | Paginate. |
| **Look** | Reference list standard. |
| **Approach** | Shared reference page template for 29–32. |

---

### Page 30 — Zones `/reference/zones`

| | |
| --- | --- |
| **Scope** | `/reference/zones` + detail |
| **Business** | Geography — zones. |
| **API** | `zones` reference |
| **Approach** | Same template as Page 29; parent region linkage. |

---

### Page 31 — Woredas `/reference/woredas`

| | |
| --- | --- |
| **Scope** | `/reference/woredas` + detail |
| **Business** | Geography — woredas. |
| **API** | `woredas` reference |
| **Approach** | Zone parent filter aligned with API. |

---

### Page 32 — Kebeles `/reference/kebeles`

| | |
| --- | --- |
| **Scope** | `/reference/kebeles` + detail |
| **Business** | Geography — kebeles. |
| **API** | `kebeles` reference |
| **Approach** | Woreda parent filter aligned with API. |

---

### Page 33 — Languages `/reference/languages`

| | |
| --- | --- |
| **Scope** | `/reference/languages` + detail |
| **Business** | Supported languages reference. |
| **API** | `languages` reference |

---

### Page 34 — Units `/reference/units`

| | |
| --- | --- |
| **Scope** | `/reference/units` + detail |
| **Business** | Units of measure. |
| **API** | `units-of-measure` reference |

---

### Page 35 — Categories `/reference/categories`

| | |
| --- | --- |
| **Scope** | `/reference/categories`, `/reference/categories/[id]` |
| **Business** | Goods categories (admin). |
| **API** | `goods-categories` reference |

---

### Page 36 — Marking types `/reference/marking-types`

| | |
| --- | --- |
| **Scope** | `/reference/marking-types` + detail |
| **Business** | Marking type reference. |
| **API** | `marking-types` reference |

---

### Page 37 — Ports `/reference/ports`

| | |
| --- | --- |
| **Scope** | `/reference/ports` + detail |
| **Business** | Port catalog (importer stamp orders). |
| **API** | `ports` reference |

---

### Page 38 — Excise tariffs `/excise-tariffs`

| | |
| --- | --- |
| **Scope** | `/excise-tariffs`, `/excise-tariffs/[id]` |
| **Business** | Excise tariff reference data. |
| **API** | Excise tariff endpoints |

---

### Page 39 — Users `/users`

| | |
| --- | --- |
| **Scope** | `/users`, `/users/[id]`, sessions, role assignments |
| **Business** | Platform user administration. |
| **API** | Users API + activate/sessions |
| **Speed** | Paginate users list. |
| **Look** | Detail tabs aligned. |
| **Approach** | No PII beyond what API exposes on admin dashboard rules. |

---

### Page 40 — Roles `/roles`

| | |
| --- | --- |
| **Scope** | `/roles`, `/roles/[id]`, permissions, `/roles/new` |
| **Business** | RBAC — roles and permissions. |
| **API** | Roles/permissions admin |
| **Approach** | `super_admin` must keep `admin:system` copy accurate. |

---

### Page 41 — Audit `/audit`

| | |
| --- | --- |
| **Scope** | `/audit` |
| **Business** | Platform audit event log (drill-down from dashboard). |
| **API** | `/admin/audit-events` |
| **Speed** | Paginate + filter; avoid loading huge windows. |
| **Look** | Dense table scroll; filters aligned. |
| **Approach** | Match dashboard audit drill-down expectations. |

---

### Page 42 — System config `/system-config`

| | |
| --- | --- |
| **Scope** | `/system-config`, `/system-config/[key]`, revisions |
| **Business** | Runtime configuration keys. |
| **API** | System config admin |

---

### Page 43 — Feature flags `/feature-flags`

| | |
| --- | --- |
| **Scope** | `/feature-flags`, `/feature-flags/[id]` |
| **Business** | Feature toggle management. |
| **API** | Feature flags API |

---

### Page 44 — Providers `/providers`

| | |
| --- | --- |
| **Scope** | `/providers` |
| **Business** | External systems (ERP echo `baseUrl` or omit for echo). |
| **API** | `PUT /admin/external-systems`, list providers |
| **Approach** | Link conceptually to Page 19 integrations. |

---

### Page 45 — Workflows `/workflows`

| | |
| --- | --- |
| **Scope** | `/workflows` |
| **Business** | Workflow definition admin. |
| **API** | Workflows API |

---

### Page 46 — Templates `/templates`

| | |
| --- | --- |
| **Scope** | `/templates` |
| **Business** | Notification templates (bilingual body/subject). |
| **API** | Templates CRUD |

---

### Page 47 — Jobs `/jobs`

| | |
| --- | --- |
| **Scope** | `/jobs` |
| **Business** | Background job monitoring. |
| **API** | Jobs admin API |

---

### Page 48 — Issuance `/issuance`

| | |
| --- | --- |
| **Scope** | `/issuance` |
| **Business** | Certificate/issuance admin flows. |
| **API** | Issuance endpoints per admin console doc |

---

## Done checklist (each page)

**Align (A)**

- [ ] **L1 Effective** paths recorded; L2 gaps updated if gateway missing pieces  
- [ ] Primary reads/mutations match contract; no fake empty lists on errors  

**Refactor (B)** — in page scope only

- [ ] Dead/unreachable code removed; duplication reduced using existing layout/form patterns  
- [ ] Touched `lib/api/*` consistent with `query` / `runMutation` rules  

**Polish (C)** — includes **[Track C — UI polish](#track-c--ui-polish-every-page-including-responsive)** every time

- [ ] Theme, layout components, i18n ([`DEV_CHECKLIST.md`](docs/DEV_CHECKLIST.md) §1–4, §6–7) on touched UI  
- [ ] **Responsive table** (phone / narrow / tablet+ / wide) completed for **this page’s routes**  
- [ ] Page **shape** row (shell / dashboard / list / detail / reference / special) checked  
- [ ] EN/AM keys for new strings  
- [ ] No new ad-hoc pixel breakpoints in page-scoped styles  

**Verify once**

- [ ] `npm run check:ui`  
- [ ] `npm run check:api` if routes/API paths changed  
- [ ] Index status → **Done** + date  

### Confirmation log

| Date | Page | Mode | L1 Effective | Notes |
| --- | --- | --- | --- | --- |
| | | full / align / polish | | |

---

## Changelog

| Date | Change |
| --- | --- |
| 2026-11-04 | **Track C:** shared UI polish + responsive bar on every page slice |
| 2026-11-04 | **Agile:** `AGILE_DELIVERY.md` — Align+Refactor+Polish per page; MoSCoW; one WIP |
| 2026-11-04 | **SSOT:** `SOURCE_OF_TRUTH.md` + `CONTRACT_INDEX.md`; archives are chronology only |
| 2026-11-04 | Doc resolution: Effective index + code (supersedes “pick newest folder”) |
| 2026-11-04 | Rewritten as **48 nav pages + shell**, one plan block per page |
| 2026-11-04 | Initial upgrade program |
