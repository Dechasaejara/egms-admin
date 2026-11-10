# APP — L2 single source of truth (this repository)

Next.js **administration console** for EGMS: Keycloak OIDC, httpOnly cookies, gateway at `EGMS_API_BASE_URL`.

| Read first | File |
| --- | --- |
| How to build | [`DEVELOP.md`](DEVELOP.md) |
| API / product contracts | [`CONTRACT.md`](CONTRACT.md) |
| Page backlog | [`UPGRADE_CHECKLIST.md`](../UPGRADE_CHECKLIST.md) |

**Truth order:** `npm run check:api` → **CONTRACT** Effective row → **this file** → code.

---

## Who uses this app

| Persona | This repo | Dashboard API |
| --- | --- | --- |
| `super_admin` | **Only role** — login + shell | `GET /dashboard/admin` on `/` |
| `tax_authority` | **Not** — use egms-tax | `GET /dashboard/tax` |
| `org_admin` | **Not** — use egms-org | `GET /dashboard/organization` |
| `field_officer` | **Not** — mobile / officer app | No `/dashboard/*` |

Portal gate: `requireAdminPortalSession()` (`egms-admin` client). **Do not** call tax/org dashboard APIs from this shell unless product reopens multi-persona admin.

Navigation: `data/nav.json`. Visibility: `lib/auth/permissions.ts` + per-page `ForbiddenState`.

---

## Session and scope

1. **OIDC** — `NEXT_PUBLIC_OIDC_*`; see [`CONTRACT.md`](CONTRACT.md) auth Effective rows.
2. **Profile** — `GET` or `POST /auth/me`. Gateway unreachable → `GatewayUnreachableScreen`, not an empty shell.
3. **Permissions** — menus and create/edit from `data.permissions` on `/auth/me`; gateway enforces mutations.
4. **Organization scope** — `OrganizationScopeFilter`; cookie `egms_org`; default **All** for national users.

---

## UI patterns (summary)

Full rules: [`DEVELOP.md`](DEVELOP.md) (design system + checklist).

| Pattern | Use |
| --- | --- |
| **List** | `PageHeader` → `PageListShell` → `DataGrid` + `LIST_GRID_FEATURES` |
| **Detail** | `PageHeader` → `DetailLayout` (main + `LifecycleAside`) |
| **Reads** | `query` / `queryRecord` in `lib/query.ts` |
| **Writes** | `MutationForm` / `lib/actions/*` + `lib/api/*` only |
| **Gold references** | List: `catalog/page.tsx`, `facilities/page.tsx` · Detail: `organizations/[id]/page.tsx` |

**Dashboard:** `lib/dashboard.ts` normalizes `GET /dashboard/admin`; chart labels via `lib/dashboard-labels.ts`.

---

## Route ↔ API

### Super-admin and platform config

| Route | API prefix | Contract topic |
| --- | --- | --- |
| `/users`, `/users/[id]` | `/users`, `/field-officers` (officer picker), `/officer-devices` on field officers | 10, 25 |
| `/officer-devices`, `/officer-devices/[id]` | `GET/POST /officer-devices`, `GET /officer-devices/:id`, `POST …/enrollment-tokens`, `POST …/reassign` — no PATCH/DELETE | 25 |
| `/roles` | `/admin/roles`, `/admin/permissions` | 10 |
| `/reference/*` | `/admin/reference/{resource}` | 10 |
| `/feature-flags` | `/admin/feature-flags` | 10 |
| `/system-config` | `/admin/system-config` | 10 |
| `/workflows` | `/admin/workflows`, `/admin/workflow-instances` | 10 |
| `/jobs` | `/admin/job-schedules`, `/admin/report-jobs` | 10 |
| `/providers` | `/admin/external-systems` | 10 |
| `/templates` | `/admin/notification-templates` | 10 |
| `/audit` | `/admin/audit-events` | 10 |
| `/uid-policies` | `/admin/uid-policies` | 05 |

### Registry and licensing

| Route | APIs |
| --- | --- |
| `/organizations`, `/onboarding` | `/organizations` |
| `/facilities` | `/facilities`, production lines |
| `/catalog` | Products / variants / packaging |
| `/licenses` | License applications and issued |

### Stamps, production, logistics

| Route | APIs | Contract |
| --- | --- | --- |
| `/stamps/orders`, `/inventory` | Stamp orders, inventory | 05 |
| `/stamps/batches` | UID batches, policies | 05, 17 |
| `/stamps/dot-code` | `/admin/dotcode/*` | 22 |
| `/production` | Stamp ops panel | 05 |
| `/payments` | `/admin/payments` | 20 |
| `/stamp-reconciliations` | `/admin/stamp-reconciliations` | 21 |
| `/distribution` | Distribution partners | 15 |
| `/operations` | Production line board | 16 |
| `/schedules` | CIP + maintenance | 23 |
| `/shipments` | Trace, shipments | 18 |
| `/devices` | `/admin/devices`, monitor, physical profiles | 17, 24 |
| `/edge` | Edge gateways | 19 |
| `/integrations` | External systems, integration requests | 19 |

### Compliance, search, platform mode

| Route | APIs |
| --- | --- |
| `/compliance/*` | Alerts, cases, inspections, enforcement |
| `/reports` | Report jobs |
| `/broadcasts` | Broadcast composer | 23 |
| Header search | `GET /search` when `canReadSearch` |
| Notification bell | Notifications stream + preferences |

`PlatformModeProvider` + `PlatformBanner` reflect topic **23**. Destructive actions: confirm + `reason` when DTO allows.

---

## Factory printers (`/devices`)

`app/(app)/devices/*`, `lib/api/factory-print.ts`.

| Action | API | UI |
| --- | --- | --- |
| Register | `POST /admin/devices` | Grid **New**; `deviceKey` once |
| Reclassify | `POST /admin/devices/:id/reclassify` | Detail aside |
| Approve profile | `POST /admin/physical-profiles/:id/approve` | Global profile section |
| List catalog | `GET /admin/devices` (paginated) | **Required for table** — if 404, notice + open-by-id |

Attach printer to line: facility / production line (`POST /production-lines/:id/printers`) — org permission.

---

## Trace / shipments (`/shipments`)

`app/(app)/shipments/*`, `lib/api/trace.ts`.

| Action | API | UI |
| --- | --- | --- |
| Create pack | `POST /organizations/:orgId/trace/entities` | Grid **Create pack** → **Open pack** |
| Pack / seal / unpack | `POST …/entities/:id/pack|seal|unpack` | `/shipments/entities/[id]` aside |
| Create shipment | `POST …/trace/shipments` | Grid **Create shipment** → **Open shipment** |
| Allocate / dispatch / receive | `POST …/shipments/:id/allocate|dispatch|receive` | `/shipments/loads/[id]` aside |

**No paginated list:** gateway exposes POST create + GET by id only. List GET returns 404 — one `ui-section-desc` on the list page; post-create **Open pack** / **Open shipment** in the create modal (gold list shell, not a separate lookup form).

Org scope: header `OrganizationScopeFilter` + `organizationId` query on detail links.

---

## Stamps, batches, UID (operational notes)

Browser `:3001/stamps/...` are **Next routes**, not the API.

| UI route | Gateway |
| --- | --- |
| `/stamps/orders/{orderId}` | `GET /stamp-orders/{orderId}` |
| `/stamps/batches/{batchId}` | `GET /stamp-batches/{batchId}` then order |
| `/stamps/jobs/{jobId}` | `GET /admin/uid-batches/{jobId}` |
| UID generate | `POST /admin/uid-batches/generate` `{ stampBatchId, serializationRuleId?, quantity? }` |

Redirects: `/stamps/{id}` → orders; `/uid-batches` → batches; cross-entity UUIDs redirect when type mismatches.

**404 on order detail:** often missing row; for some roles **DRAFT** orders return 404 from gateway (same as missing).

**UID generate:** use **stamp batch** id after **APPROVED** — not order id. Form: `UidBatchGenerateForm.tsx`.

**DOTCODE_ISSUANCE:** gateway env (`lab` / `hsm`); admin `/issuance` shows live mode. **EGMS-DOT-1** → fix gateway, not admin.

**Notifications:** `lib/notifications.ts` — `stamp_order` + order id vs `stamp_batch` / `uid_batch`.

---

## Failure behavior

| Symptom | UI |
| --- | --- |
| Gateway down on `/auth/me` | `GatewayUnreachableScreen` |
| Missing permission | `ForbiddenState` |
| Primary list fetch failed | `PageFailure` |
| Widget failed | `SectionFailure` |
| Unknown id | `notFound()` |

Do not `.catch(() => [])` on primary page data.

---

## Gaps (track with gateway)

1. **`GET /admin/devices`** — paginated printer catalog; UI fallbacks until shipped.
2. **Job schedules** — UI lists; cron execution not implemented.
3. **Feature flags** — stored; not all modules read flags.
4. **Reporting / production-run** — limited APIs documented in README.

When adding an admin route: Effective contract topic + row here + `lib/api/*` + `app/(app)/` + permissions + i18n keys.

---

## Maintenance

New gateway wave: update [`CONTRACT.md`](CONTRACT.md) (Effective + changelog), then rows and gaps **here**. Do not paste full platform specs into this file.

| Date | Change |
| --- | --- |
| 2026-11-09 | Merged `12-admin-console.md`, `STAMPS_AND_UID.md` into APP.md |
