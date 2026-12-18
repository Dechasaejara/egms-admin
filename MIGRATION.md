# EGMS Admin — In-place refactor waves

Living checklist for upgrading and refactoring **this** repo toward `decissions.md`. Contracts: sibling `egms-docs`. Do not rebuild in a second app.

Mark a wave **done** only after human accept. One route archetype per agent turn (`egms-admin-slice`).

Status legend: `[ ]` pending · `[~]` in progress · `[x]` accepted

---

## Wave 0 — Platform alignment

- [ ] Next.js / React bump to the agreed latest (isolated upgrade slice)
- [ ] `features/` folder + first thin-page pattern proven on one route
- [ ] `components/ui/*` adapters as the stable import surface (no new domain UI under `components/<domain>/`)
- [ ] `lib/api` / `lib/auth` / `lib/dal` aligned with D4 (`server-only`, envelope, PKCE)
- [ ] Auth routes still work: `/login`, callback, silent-renew
- [ ] `cacheComponents` / `partialPrefetching` when supported by installed Next
- [ ] `lint` + `build` (+ `npm run verify` when practical) PASS
- [ ] Manual QA: Keycloak login → home → sign out

Skill: `egms-admin-foundation` (upgrade + foundation alignment, not greenfield scaffold).

---

## Wave 1 — Gold registry

- [ ] `/organizations` list (paged) → `features/organizations`
- [ ] `/organizations/[id]` detail
- [ ] `/organizations/[id]/members/[memberId]`
- [ ] `/facilities` list (bounded + org scope) → `features/facilities`
- [ ] `/facilities/new`
- [ ] `/facilities/[id]` detail

---

## Wave 2 — Identity & access

- [ ] `/users` list / new / `[id]` (+ roles, sessions nests)
- [ ] `/roles` list / new / `[id]` (+ permissions nest)
- [ ] `/permissions`
- [ ] `/account` + `/account/security`

---

## Wave 3 — Catalog & reference

- [ ] `/catalog` list / new / `[id]` (+ variants, packaging)
- [ ] `/categories` list / `[id]`
- [ ] `/reference` (+ `[resource]`, `[resource]/[id]`, categories)

---

## Wave 4 — Licensing & compliance

- [ ] `/licenses` list / `[id]` / applications
- [ ] `/compliance/alerts` list / `[id]`
- [ ] `/compliance/cases` list / `[id]`
- [ ] `/compliance/reports` list / `[id]`
- [ ] `/compliance-rules` list / `[code]`

---

## Wave 5 — Production & operations

- [ ] `/operations` list / `[lineId]`
- [ ] `/production`
- [ ] Facility production-lines / runs nests
- [ ] `/schedules` (+ changeover, cip, maintenance)
- [ ] `/jobs`
- [ ] `/inspection-templates`

---

## Wave 6 — Stamps & UID

- [ ] `/stamps` tree (orders, batches, jobs, dot-code, items)
- [ ] `/uid-policies` list / new / `[id]` (+ components)
- [ ] `/uid-batches` list / `[id]`
- [ ] `/issuance`
- [ ] `/stamp-reconciliations` list / `[id]`

---

## Wave 7 — Devices & edge

- [ ] `/devices` list / `[id]`
- [ ] `/officer-devices` list / `[id]`
- [ ] `/edge` (+ devices, gateways)
- [ ] `/integrations` list / `[id]`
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
- [ ] `/verification/analytics` (+ scans) / `/verification/risk`
- [ ] `/reports` (+ jobs)
- [ ] `/notifications/ops` / `preferences`
- [ ] `/broadcasts` list / `[id]`

---

## Wave 10 — Platform config, residual & cleanup

- [ ] `/system-config` list / `[key]` (+ revisions)
- [ ] `/feature-flags` list / `[id]`
- [ ] `/templates`
- [ ] `/workflows`
- [ ] `/designer`
- [ ] `/onboarding`
- [ ] Retire leftover `components/<domain>/` after all consumers moved
- [ ] Thin or remove Crown / bridge CSS (dedicated DS cleanup slice)
- [ ] Any remaining routes not listed above

---

## Done means

- Touched routes follow D2–D4 (`features/`, thin `app/`, server-only `lib/`, DS adapters)
- Behavior preserved unless the packet intentionally changed it
- Human accepted and committed
