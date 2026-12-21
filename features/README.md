# Golden template — Milestone 1

Guide for shipping one EGMS Admin domain the same way every time. Copy this shape; do not invent a second admin app.

**Grammar gold:** [`users/`](./users/) (`UsersListPage` / `UserDetailPage`) — see [`FEATURE-TEMPLATE.md`](./FEATURE-TEMPLATE.md).  
**Wave 1 visual gold:** [`organizations/`](./organizations/) (Stitch list/detail target). Users stays the list/detail/mutation grammar.

## Reuse first

Check `@dechasaejara/react` first; reuse existing components and only add truly missing primitives to `components/ds-next/`.

Reuse these before writing local UI:

| Role | DS |
| --- | --- |
| Shell / chrome | `AppShell`, `ThemeSwitcher` |
| Page | `AdminPageHeader`, `PageListShell`, `Card` |
| Lists | `DataGrid` (mobile **cards**) |
| Forms / dialogs | `FormModal`, `ConfirmDialog`, `Dialog`, `Button`, `Input`, `Select` |
| Status / empty | `AdminStatusBadge`, `AdminEmptyState` |
| KPIs | `KpiWidget`, `KpiWidgetGrid` — **only** when the payload already has the number |

Prefer `@dechasaejara/react` or existing `@/components/ui/*` wrappers that already map that DS (`DataGrid`, `PageHeader` → `AdminPageHeader`, `PageListShell`, `StatusBadge` → `AdminStatusBadge`). Do not fork Button/Card/Dialog in the app.

## `components/ds-next/` boundary

- Zero EGMS domain logic (no org/user/license rules, no `/auth/me` checks, no gateway calls).
- Tokens CSS bridge only, unless a **genuine** DS gap exists.
- A real gap: add the smallest missing primitive here (or bump the package when the human publishes). Never park domain views under `components/ds-next/`.

## Domain blueprint

```text
features/<domain>/
  schemas.ts          # Zod — contract fields/enums only
  api.ts              # list/detail/mutation calls (page/limit on the wire)
  actions.ts          # Server Actions; authorize from /auth/me
  components/         # List/Detail UI, grids, forms
  __tests__/          # lock documented values; reject undocumented ones

app/(app)/<domain>/page.tsx         # thin: loadPageBootstrap → ListPage
app/(app)/<domain>/[id]/page.tsx    # thin: loadPageBootstrap → DetailPage
```

List URL is SSoT (`page`, `pageSize`). Gateway lists send `page` + `limit`. Feature page owns `FeatureResult` + permission gate. Mutations: authenticate → validate → authorize → act. Hide actions the actor cannot perform; hiding is not authorization.

## Backend contract

Sibling [`egms-docs`](../../egms-docs) is truth. Match endpoints, query params, fields, enums, status values, `page`/`limit`, and `/auth/me` permission codes.

- Never fabricate fields, KPIs, filters, or statuses.
- Drive badges, filters, and parsers from documented values.
- If the live UI disagrees with `egms-docs`, follow the contract and record the mismatch.

## PR checklist

- [ ] Contract tests **PASS** (documented filters/enums/fields; undocumented values rejected)
- [ ] Reuse DS — no duplicate primitives
- [ ] `components/ds-next/` only for genuine gaps (no domain logic)
- [ ] i18n EN + AM for new copy
- [ ] Light + dark
- [ ] Mobile DataGrid cards
- [ ] Permission gates from `/auth/me` (UI hide + server authorize)
- [ ] `npm run build`, `npm run lint`, and `npm test`
