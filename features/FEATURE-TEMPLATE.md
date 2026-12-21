# Feature page shape (locked on `/users`)

Gold: [`users/UsersListPage.tsx`](./users/UsersListPage.tsx) + [`users/UserDetailPage.tsx`](./users/UserDetailPage.tsx) + thin [`app/(app)/users/page.tsx`](../app/(app)/users/page.tsx) and [`app/(app)/users/[id]/page.tsx`](../app/(app)/users/[id]/page.tsx).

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

Users is the locked reference. Other domains follow this grammar in the Phase A → domain loop (organizations first).

## Web metrics

Root [`components/WebVitals.tsx`](../components/WebVitals.tsx) — every page, **dev log only**. Not a per-route concern.
