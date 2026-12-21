# EGMS Admin — In-place refactor waves

Living **status map** for upgrading and refactoring **this** repo. Contracts: sibling `egms-docs`. Locks: skill `egms-admin-engineering` → `egms-locks.md`. Do not rebuild in a second app.

**Cross-cutting:** every page slice must respect **request thrift** (no junk/N+1/fan-out storms that trigger gateway `429` / `ThrottleException`).

Mark a wave **done** only after human accept. Phase A locks shared list/detail/mutation/API grammar. After Phase A, loop one domain at a time (list + detail + mutations together). Organizations is the first domain. Human names the next slice — this file is not a forced gold-route order.

## Phase A — Shared grammar

- [x] Lists: URL `page`/`pageSize` (default 20); wire `page` + `limit`
- [x] Mutations: `authorize` from `/auth/me` codes; hide 403 actions; no `isPlatformAdmin` action bypass
- [x] Envelope client for JSON, download, refresh, SSE; audit export CSV
- [x] `Idempotency-Key` on stamp lifecycle, UID generate, compliance case actions, report run
- [x] `/users` list + `/users/[id]` detail grammar locked in `FEATURE-TEMPLATE.md`
- [x] Human accept Phase A

Status legend: `[ ]` pending · `[~]` in progress · `[x]` accepted

---

## Wave 0 — Platform alignment

- [x] Next.js / React bump to the agreed latest (isolated upgrade slice) — Next `16.5.3`, React `19.3.1`
- [~] `features/` folder + first thin-page pattern proven on one route — proven on `/login` → `features/auth` (awaiting human accept)
- [~] `components/ui/*` for EGMS composites / real wrappers; direct `@dechasaejara/*` OK — stop growing domain UI under `components/<domain>/`
- [~] `lib/api` / `lib/auth` / `lib/dal` aligned (`server-only`, envelope, PKCE) — present; tighten per slice
- [~] Auth routes still work: `/login` thin-page migrated; callback/silent-renew import-retarget only — needs Manual QA
- [x] `cacheComponents` / `partialPrefetching` when supported by installed Next — enabled; routes use `instant = false` until converted
- [~] `lint` + `build` (+ `npm run verify` when practical) — `build` PASS after login slice; `lint` / `check:ui` FAIL (pre-existing Crown/hex + stricter eslint; not fixed in this slice)
- [ ] Manual QA: Keycloak login → home → sign out

Skill: `egms-admin-foundation` (upgrade + foundation alignment, not greenfield scaffold).

---

## Wave 1 — Gold registry

- [~] `/organizations` list (paged) → `features/organizations` — Stitch/visual golden template (`features/README.md`)
- [~] `/organizations/[id]` detail → `features/organizations` (permission gate, KPIs from real totals, contract statuses)
- [~] `/organizations/[id]/members/[memberId]` → `features/organizations`
- [~] `/facilities` list (bounded + org scope) → `features/facilities`
- [~] `/facilities/new`
- [~] `/facilities/[id]` detail
- [~] `/facilities/[id]/production-lines/[lineId]` (+ runs nest) → `features/facilities`

---

## Wave 2 — Identity & access

- [x] `/users` list / new / `[id]` (+ roles, sessions nests)
- [~] `/field-officers` list (URL-driven page/status; create + status edit; 5-part schemas/api/actions/tests) → `features/field-officers`
- [x] `/roles` list / new / `[id]` (+ permissions nest; catalog tab)
- [x] `/permissions` → redirect to `/roles?tab=permissions`
- [x] `/account` + `/account/security`

---

## Wave 3 — Catalog & reference

- [~] `/catalog` list / new / `[id]` (+ variants, packaging) → `features/catalog`
- [~] `/categories` list / `[id]` → redirect to `/reference/categories*`
- [~] `/reference` (+ `[resource]`, `[resource]/[id]`, categories) → `features/reference`
- [~] `/excise-tariffs` list / `[id]` → `features/excise-tariffs`

---

## Wave 4 — Licensing & compliance

- [~] `/licenses` list / `[id]` / applications → `features/licenses`
- [~] `/compliance/alerts` list / `[id]` → `features/compliance`
- [~] `/compliance/cases` list / `[id]` → `features/compliance`
- [~] `/compliance/reports` list / `[id]` → `features/compliance`
- [~] `/compliance-rules` list / `[code]` → `features/compliance-rules`
- [~] `/verification/analytics` (+ scans) / `/verification/risk` → `features/verification`

---

## Wave 5 — Production & operations

- [~] `/operations` list / `[lineId]` → `features/operations`
- [~] `/production` → `features/production`
- [~] Facility production-lines / runs nests (shipped with Wave 1 facilities slice)
- [~] `/schedules` (+ changeover, cip, maintenance) → `features/schedules`
- [~] `/jobs` → `features/jobs`
- [~] `/inspection-templates` → `features/inspection-templates`
- [~] `/designer` → `features/designer` (studio UI remains under `components/designer`)

---

## Wave 6 — Stamps & UID

- [~] `/stamps` tree (orders, batches, jobs, dot-code, items) → `features/stamps`
- [~] `/uid-policies` list / new / `[id]` (+ components) → `features/uid-policies`
- [~] `/uid-batches` list / `[id]` → `features/uid-batches`
- [~] `/issuance` → `features/issuance`
- [~] `/stamp-reconciliations` list / `[id]` → `features/stamp-reconciliations`

---

## Wave 7 — Devices & edge

- [~] `/devices` list / `[id]` → `features/devices`
- [~] `/officer-devices` list / `[id]` → `features/officer-devices`
- [~] `/edge` (+ devices, gateways) → `features/edge`
- [~] `/integrations` list / `[id]` → `features/integrations`
- [ ] `/providers`

---

## Wave 8 — Inventory, distribution, money

- [ ] `/inventory` list / `[id]`
- [ ] `/distribution` list / `[id]`
- [ ] `/shipments` (+ entities, loads)
- [ ] `/payments` list / `[id]`

---

## Wave 9 — Oversight & messaging

- [ ] `/` home dashboard
- [ ] `/analytics`
- [ ] `/audit`
- [~] `/verification/analytics` (+ scans) / `/verification/risk` (shipped with Wave 4 Batch 3)
- [ ] `/reports` (+ jobs)
- [ ] `/notifications/ops` / `preferences`
- [ ] `/broadcasts` list / `[id]`

---

## Wave 10 — Platform config, residual & cleanup

- [ ] `/system-config` list / `[key]` (+ revisions)
- [ ] `/feature-flags` list / `[id]`
- [ ] `/templates`
- [ ] `/workflows`
- [~] `/designer` (shipped with Wave 5 Batch 3)
- [ ] `/onboarding`
- [ ] Retire leftover `components/<domain>/` after all consumers moved
- [ ] Thin or remove Crown / bridge CSS (dedicated DS cleanup slice)
- [ ] Any remaining routes not listed above

---

## Done means

- Touched routes follow D2–D4 (`features/`, thin `app/`, server-only `lib/`, DS adapters)
- Behavior preserved unless the packet intentionally changed it
- Human accepted and committed
