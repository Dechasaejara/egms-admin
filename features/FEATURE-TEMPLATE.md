# Feature page shape (locked on `/users`)

**Start here for Milestone 1:** [`README.md`](./README.md) — reuse-first DS rule, 5-part `features/<domain>/` blueprint, contract, PR checklist.

**Grammar gold:** [`users/UsersListPage.tsx`](./users/UsersListPage.tsx) + [`users/UserDetailPage.tsx`](./users/UserDetailPage.tsx) + thin [`app/(app)/users/page.tsx`](../app/(app)/users/page.tsx) and [`app/(app)/users/[id]/page.tsx`](../app/(app)/users/[id]/page.tsx).

**Visual gold (Wave 1 / Stitch):** [`organizations/`](./organizations/). Users remains list/detail/mutation grammar.

Reuse first: check `@dechasaejara/react` first; reuse existing components and only add truly missing primitives to `components/ds-next/`.

## Grammar

- Thin `app` route: `loadPageBootstrap` → one feature page module
- Feature page owns load + `FeatureResult` kind branch + UI
- RSC + `query()`; permission gate before EGMS calls
- List URL is SSoT (`page`, `pageSize`); gateway lists send `page` + `limit`
- Mutations go through Server Actions; `runMutation` / `runRedirect` require `authorize` from `/auth/me` codes
- Hide actions the actor cannot perform
- DS fields (`TextField`, `DropdownField`) on forms — no native `.field` inputs on locked surfaces
- Page data only on the page — do not pull create-only payloads on every list refresh
- Shell chrome (`/reference/languages`, `/system/status`) lives in layout streams

## Lists and details

| Archetype | Module |
| --- | --- |
| list | `features/<domain>/<Domain>ListPage.tsx` |
| detail | `features/<domain>/<Domain>DetailPage.tsx` |

Users is the locked grammar reference. Organizations is the Stitch/visual golden template. Other domains follow this grammar in the Phase A → domain loop (organizations first). New slices should also land the 5-part layout in [`README.md`](./README.md).

## Web metrics

Root [`components/WebVitals.tsx`](../components/WebVitals.tsx) — every page, **dev log only**. Not a per-route concern.
