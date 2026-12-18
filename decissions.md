# EGMS Admin — North Star

Single project rulebook for architecture, file ownership, design system, security, performance, and agent workflow. Prefer this file over `docs/DEV.md` / `docs/EGMS.md` for agent architecture and delivery decisions; keep those docs for historical product notes until a slice retires them.

**Locked choices**

- Doc stack: this file + slim `AGENTS.md` pointer (1B).
- Layout: thin `app/`, domain work in `features/<domain>/` (2B) — migrate in place, do not start a second app.
- Agent context: one always-on north-star rule + four folder rules; deep Next.js standards load via skill `egms-admin-engineering` / [`Nextjs_engineering.md`](./Nextjs_engineering.md) — not always-on (cost).

This repo is the **live product**. Refactor route by route toward the target tree. Sibling `egms-docs` is API product truth. Do not copy folder layout from abandoned greenfield experiments (`egms-admin-dashbaord`).

---

## Precedence

When instructions conflict, resolve in this order:

1. Applicable law, security policy, and explicit user/product requirements for the current task.
2. This file (`decissions.md`) and `AGENTS.md` (including Next.js auto-injected blocks).
3. Relevant `egms-docs` contracts for the slice under work.
4. Official docs for the **installed** Next.js / React / library versions (`node_modules/next/dist/docs/` and package docs).
5. `Nextjs_engineering.md` via skill `egms-admin-engineering` (when loaded for depth).
6. Existing route behavior in this repo (preserve unless the slice intentionally changes it).
7. General engineering convention.

Do not silently reconcile conflicts. Call them out, preserve safe behavior, and update this file when a decision changes.

---

## Target tree

```text
app/                      # routes, layouts, loading/error — compose features only
features/<domain>/        # page UI, forms, view-models, feature hooks/schemas
components/
  layout/                 # AppShell, headers — shared chrome
  ui/                     # thin adapters → @dechasaejara/react (no second UI kit)
lib/
  api/                    # server-only endpoint adapters + envelope parsing
  auth/                   # Keycloak/OIDC session helpers (server-only where privileged)
  dal.ts / server/        # session gate, shared server helpers
```

Ownership rules:

- Route files stay thin: authorize and fetch via `lib/*`, render from `features/<domain>/`.
- Domain UI does **not** grow under `components/<domain>/` — move existing domain folders into `features/` as each slice lands.
- Promote into `components/` only when a second feature needs the same piece.
- Colocate tests next to the feature or under `features/<domain>/__tests__`.
- Prefer small, clearly named files (one job each).

---

## D1 — Single north star document

`decissions.md` is the only project rulebook for architecture, file ownership, security, performance, design-system usage, and agent workflow.

Agents **MUST** read this file before planning or coding. Training memory, blog posts, and patterns from other repos lose to this file plus installed Next.js docs.

---

## D2 — Features-first App Router structure

- Default composition: `app/**/page.tsx` → feature modules → DS adapters.
- Keep `loading.tsx` / `error.tsx` / layouts in `app/` for route UX boundaries.
- Feature modules own UI specific to that domain; shared chrome stays in `components/layout`.
- Avoid circular imports; never import `app/` route modules into `features/` or `lib/`.
- In-place slices may leave unmigrated `components/<domain>/` alone until that domain’s turn.

---

## D3 — Design system as UI SSoT

Packages:

- `@dechasaejara/react`
- `@dechasaejara/themes`
- `@dechasaejara/brand-egms`

Rules:

- Interaction chrome comes from the design system via **1:1 adapters** in `components/ui/*`. Features, pages, and layout import `@/components/ui/*` only — not `@dechasaejara/react` directly (except while a dedicated adapter-migration slice is in progress).
- No new local Button / Card / theme forks; no new page-level paint stacks that bypass the DS.
- Existing Crown / bridge CSS may remain until a dedicated DS cleanup slice removes it — do not thicken bridges.
- Product copy, gateway contracts, and domain view-models stay in `features/` and `lib/`, not inside the DS.
- **DS gap:** if a needed control is missing from the published packages, stop and ask the human to add it to the design system, publish, and bump here. Do not invent a parallel kit in this repo.
- **Upgrade resilience:** DS and Next bumps are isolated slices that retarget adapters/providers first so features stay stable.

---

## D4 — Server-first data, auth, and security boundary

- Default to React Server Components; add `use client` only for real interactivity.
- Call the EGMS API through `lib/api/*` marked `server-only`. The browser never holds service credentials.
- Auth: Keycloak Authorization Code + PKCE, public client `egms-admin` (see sibling `egms-docs/FRONTEND_AUTH.md`). Drive menus and actions from EGMS `/auth/me` permissions — hide controls the user cannot succeed with.
- Honor the EGMS response envelope, pagination (`page` / `limit`), and error codes from sibling `egms-docs/01-conventions.md`. Show `error.message`; log `correlationId` for support.
- Prefer `cacheComponents` / `partialPrefetching` when the installed Next.js supports them and the slice owns that config change. Document freshness and invalidation per route archetype; do not invent ad-hoc client caches without a measured need.

---

## D5 — Agent-first delivery loop (human review / accept / commit)

Refactor page by page inside this repo — not a big-bang rewrite and not a second app:

```text
Plan (agent) → Implement one route/feature slice → Verify → Human review → Human accept & commit
```

Rules:

- One user-visible outcome per turn (one route archetype: `list` | `detail` | `dashboard` | `form` | `auth` | `upgrade`).
- State a short plan and a Won't list before multi-file or high-risk work; do not expand scope.
- Do **not** create git commits unless the human explicitly asks.
- Verify with real commands (`lint`, `build`, project checks). Never claim runs that did not happen.
- Preserve current user-visible behavior unless the packet says otherwise.

---

## Agent operating rules

An agent **MUST**:

1. Read `decissions.md`, nearest `AGENTS.md`, and the relevant `egms-docs` contract before editing.
2. Inspect installed Next.js docs when APIs or conventions may differ from training data.
3. Propose a concise plan for multi-file or high-risk work; wait for acceptance when scope is ambiguous.
4. Implement only the requested slice — no drive-by refactors, unrelated formatting, or dependency adds.
5. Put new or moved domain UI in `features/<domain>/`; keep `app/` thin; put adapters only in `components/ui`.
6. Use DS primitives or 1:1 adapters; do not invent a parallel UI kit.
7. Keep privileged fetch and session logic in server-only `lib/*`; hide unauthorized actions in the UI.
8. Report exact verification commands and `PASS` / `FAIL` / `NOT RUN` (with reason).
9. End with a short diff summary and risks; leave commit to the human.

An agent **MUST NOT**:

- Rewrite multiple unrelated routes in one turn.
- Grow new domain UI under `components/<domain>/`.
- Put secrets, tokens, or service credentials in client bundles or logs.
- Claim verification, builds, or browser checks that were not run.
- Scaffold a parallel greenfield admin app for this product.

---

## Task packet template

```text
@decissions.md @AGENTS.md @<egms-docs contract> @<relevant files>

Outcome: <one user-visible outcome>
Archetype: list | detail | dashboard | form | auth | static | upgrade
Scope: <routes / features / lib modules>
Preserve: <behavior that must remain>
Contracts: <API, permissions, DS tokens>
Must: <D1–D5 rules that apply>
Won't: <explicit exclusions>
Verify: <commands and manual flows>
```

---

## Completion report template

```text
Implemented
- <behavior and key files>

Preserved
- <important behavior retained>

Verification
- <command>: PASS | FAIL | NOT RUN (reason)
- <manual/browser>: PASS | FAIL | NOT RUN (reason)

Risks / follow-up
- <limitation, contract gap, or none>
```

---

## Anti-patterns (reject or justify in review)

- `use client` on a route page only to fetch primary data.
- Client import of server-only DAL, credentials, or privileged API clients.
- Duplicate endpoint logic outside `lib/api/*`.
- Invented API fields or enum values that conflict with `egms-docs`.
- Local UI primitives that duplicate `@dechasaejara/react`.
- New domain feature code parked under `components/<domain>/`.
- Silent scope expansion beyond the accepted task packet.
- Committing or pushing without an explicit human request.
- Starting or continuing a second admin frontend instead of refactoring this repo.

---

## Page-by-page refactor note

Work one gold route (or tightly related pair) at a time: contract → move/create `features/<domain>` → thin page → verify → human commit. Prefer parity with current behavior; prefer the target tree and DS adapters for all touched code. After each accepted page, update only what changed in practice.

Wave checklist (status only): [`MIGRATION.md`](./MIGRATION.md).
