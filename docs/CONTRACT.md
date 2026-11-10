# CONTRACT — L1 single source of truth (gateway ↔ product)

**Authority:** This file + live gateway (`npm run check:api`). No other markdown under `docs/`.  
**Implementation:** [`APP.md`](APP.md). **Before coding:** [`DEVELOP.md`](DEVELOP.md).

**Truth order:** `npm run check:api` (refreshes [`API.md`](API.md)) → **CONTRACT** (topic row) → **APP** → code.

---

## Current wave

| Field | Value |
| --- | --- |
| **Wave** | `update-11` (merged into topic table below) |
| **Next wave** | Do **not** create doc folders. Paste backend deltas in chat (`Sync wave`) or append a short **Wave update-NN** block under [Incoming updates](#incoming-updates), then fold into the topic table and changelog. |

### Your steps

1. Backend sends changes → **`Sync wave`** (paste filenames or bullets) or **`Work doc NN-topic`**.
2. Agent brief: routes, drift (≤10 bullets). Updates **CONTRACT** + **APP** as needed. **No code.**
3. **`Go`** → implement.
4. Run **`check:api`** when paths change.

Starter: `@docs/CONTRACT.md Sync wave`

---

## Doc → route (update-11 filenames)

| Backend file | Menu | Route(s) |
| --- | --- | --- |
| `09-dashboards.md` | Overview | `/` |
| `16-production-line-operations.md` | Line operations | `/operations`, `/operations/[lineId]` |
| `17-factory-print.md` | Printers · batches | `/devices`, `/stamps/batches`, batch detail |
| `19-edge-and-integrations.md` | Edge · Integrations | `/edge`, `/integrations` |
| `23-platform-mode.md` | Schedules · Broadcasts | `/schedules`, `/schedules/cip\|maintenance/[id]`, `/broadcasts`, shell banner |
| `24-device-monitor.md` | Printer monitor | `/devices`, `/devices/[id]` |
| `25-officer-devices.md` | Field readers | `/officer-devices`; user detail for officers |
| `FRONTEND_AUTH.md` | Session | `/login`, `/callback`, `/silent-renew` |

Facilities `/facilities` + line detail when print/line docs mention attach-printer flows.

---

## Chat commands

| You say | Agent does |
| --- | --- |
| **`Sync wave`** | Map wave → routes; drift vs code/API; edit CONTRACT/APP if needed. **No code.** |
| **`Work doc 24-device-monitor`** | Single-topic brief. **No code** until **`Go`**. |
| **`Go`** | Code scoped to the brief. |
| **`Check api`** | `npm run check:api` only. |

---

## Cross-cutting (admin)

| Topic | Contract summary |
| --- | --- |
| Auth / OIDC | Keycloak client `egms-admin`; httpOnly cookies; PKCE; silent renew at `/silent-renew`. Env: `NEXT_PUBLIC_OIDC_*`, `NEXT_PUBLIC_APP_ORIGIN`. Details: **DEVELOP.md** § Stack. |
| Admin portal env | Production origins must match nginx/proxy; gateway `EGMS_API_SERVER_URL` server-side. |
| Admin nav | `data/nav.json` + permission helpers; super_admin only in this app. |
| Admin home UI | `GET /dashboard/admin` on `/`; nested series keys (`users`, `organizations`, `stampInventory`, …). |

---

## Platform topics (admin-relevant summary)

One row per topic ID. If this table and OpenAPI disagree, **OpenAPI wins** — then edit this row.

| ID | Summary |
| --- | --- |
| 01 | Pagination, envelopes, standard error shape for list APIs. |
| 02 | Organization lifecycle: register, KYC, approve, suspend, close; members. |
| 03 | Facilities, production lines, catalog products/variants/packaging; org scope on lists. |
| 04 | License applications and issued licenses; workflow states from gateway. |
| 05 | Stamp orders, inventory transitions, batches, UID policies, generate rules (batch id not order id). |
| 06 | Compliance: alerts, cases, inspections, enforcement, verification analytics hooks. |
| 07 | Field officer onboarding; HQ list/detail when API + nav confirmed; enroll on mobile. |
| 09 | Persona dashboards; **admin** uses `/dashboard/admin` only. |
| 10 | Users, roles, permissions, reference data, feature flags, system config, workflows, jobs, audit. |
| 11 | Uploads / storage URLs via gateway (signed or proxied per API). |
| 12 | Global search `GET /search` when permitted. |
| 13 | Notifications stream, preferences, templates (ops routes). |
| 14 | Reporting jobs / analytics endpoints as exposed to admin. |
| 15 | Distribution partners and tracking lists. |
| 16 | Production line operations board; line status and runs. |
| 17 | Factory printers register/reclassify; physical profiles; line attach via facilities. |
| 18 | Trace entities and shipments. |
| 19 | Edge gateways and external integrations / integration requests. |
| 20 | Admin payments mark-paid and related transitions. |
| 21 | Stamp reconciliation workflows. |
| 22 | Dot-code / dot marks lab routes under stamps. |
| 23 | Platform mode banner; maintenance/CIP windows; broadcasts. |
| 24 | Device monitor list/detail; monitor APIs alongside printer admin. |
| 25 | Officer devices HQ UI; token/reassign; registration not mobile enroll. |

---

## Page → topic (upgrade checklist)

Use with [`APP.md`](APP.md) and [`UPGRADE_CHECKLIST.md`](../UPGRADE_CHECKLIST.md).

| Page | Topic IDs |
| --- | --- |
| 00 shell | Auth, admin-portal-env, admin-nav |
| 01 overview | 09, admin-home-ui |
| 02 organizations | 02 |
| 03 facilities | 03, 16, 17 |
| 04 catalog | 03 |
| 05 licenses | 04 |
| 06–10 stamps | 05, 17, 22 |
| 11 payments | 20 |
| 12 reconciliations | 21 |
| 13 distribution | 15 |
| 14 operations | 16 |
| 15 schedules | 23 |
| 16 shipments | 18 |
| 17 devices | 17, 24 |
| 18 edge | 19 |
| 19 integrations | 19 |
| 20 uid-policies | 05 |
| 21–23 compliance | 06 |
| 24 broadcasts | 23, 13 |
| 25 notification ops | 13 |
| 26 verification analytics | 06, 14 |
| 27–28 compliance rules / templates | 06, 10 |
| 29–37 reference | 10 |
| 38 excise tariffs | 10 |
| 39–41 users / roles / audit | 10 |
| 42–48 platform config | 10, 23 |

---

## Incoming updates

*(Empty until the next backend wave. Example format only — delete example when real wave lands.)*

```markdown
### Wave update-12 (YYYY-MM-DD)
- Files: 26-foo.md, …
- Route impact: …
- Topic rows to change: 17, 24
- Changelog line: …
```

Agents **merge** this block into the topic table and doc→route table, then clear or shrink this section.

---

## Changelog

| Date | Change |
| --- | --- |
| 2026-11-04 | L1 index + wave model |
| 2026-11-05 | update-11 topics; schedules/broadcasts → 23 |
| 2026-11-09 | Three-file SSOT; merged index + workflow |
| 2026-11-09 | **Removed `_archive/`** — contracts live only in this table + gateway |
