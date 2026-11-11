# DEVELOP — L3 single source of truth (stack, design, workflow)

**Read this before every code change.** Agents: same rules in `.cursor/rules/egms-admin-ui.mdc`.

| Layer | File |
| --- | --- |
| Contracts | [`CONTRACT.md`](CONTRACT.md) |
| Routes & gaps | [`APP.md`](APP.md) |
| This handbook | **DEVELOP.md** |

**Truth order:** `npm run check:api` → **[`API.md`](API.md)** (auto-generated catalog) → **CONTRACT** → **APP** → code.

**Tracked under `docs/`:** `CONTRACT.md`, `APP.md`, `DEVELOP.md`, generated **`API.md`**, [`UPGRADE_CHECKLIST.md`](UPGRADE_CHECKLIST.md).

---

## 0. Workflow (agent-assisted)

### LOOP — five steps

| Step | You | Agent |
| --- | --- | --- |
| **1 Scope** | **Plain text is fine** — describe symptom or goal. Optional: page **NN**, `@` files, route. | Proposes **tier**, **mode**, **paths** (≤5), page **NN** if found — you confirm in step 3. |
| **2 Brief** | Ask for brief only on **L/XL** or contract work. | ≤10 bullets; **no code** yet. |
| **3 QA gate** | Answer **AskQuestion** (scope, approach, **Go** / defer). | **Mandatory:** proposed scope + paths, gaps/risks, **Must/Should/Won’t**, **minimal reads** on QA turn (see `.cursor/rules/egms-admin-ui.mdc`) — **no edits** until you **Go**. Loading/auth: `egms-admin-rsc-auth-qa.mdc`. |
| **4 Go** | **`Go`** or pick **Go — implement** in the form (+ optional **Must / Won’t** line). | Implement bounded slice; run gates once at end. |
| **5 Ship** | `check:ui` + `build` (+ `check:api` if `lib/api` or routes changed). | Update **APP** / **CONTRACT** in same PR when behavior changed. |

**Rules:** one chat = one job · one **Confirmed** page on [UPGRADE_CHECKLIST.md](UPGRADE_CHECKLIST.md) · copy **list** from `catalog/page.tsx` / `facilities/page.tsx` · copy **detail** from `organizations/[id]/page.tsx`.

**Agent persona:** **mentor / consultant** — each QA turn explains what’s going on, one blind spot, one wrong assumption to drop, and one skill this repo rewards (see `.cursor/rules/egms-admin-ui.mdc` **Owner objective**). Plain text from you is enough; agent proposes scope and teaches in the same breath.

### Three chat modes (pick one)

| Mode | First message | Code when |
| --- | --- | --- |
| **PAGE** | `Confirm page 17 — polish only` (+ `@` files) | After **QA gate** → **`Go`** |
| **WAVE** | `@docs/CONTRACT.md` + `Sync wave` or `Work doc 24-device-monitor` | After **QA gate** → **`Go`** |
| **FIX** | `@path/to/file.tsx` + one sentence (typo, i18n, single bug) | After **QA gate** → **`Go`** (shorter options, same rule) |

**Slices** ([UPGRADE_CHECKLIST.md](UPGRADE_CHECKLIST.md)): default **A+B+C** (align · refactor · polish) · `— align only` · `— polish only`.

### Phrases (full list)

| Phrase | Meaning |
| --- | --- |
| **`Confirm page NN`** | Page slice A+B+C |
| **`Confirm page NN — align only`** | Wire API/permissions to match **API.md** |
| **`Confirm page NN — polish only`** | UI/i18n/responsive only — no API drift |
| **`Sync wave`** | New backend wave — brief only |
| **`Work doc &lt;name&gt;`** | One contract topic id |
| **`Go`** | Implement agreed brief |
| **`Check api`** | `npm run check:api` (regenerates **API.md**) |

### What to read (minimum)

| Job | Open |
| --- | --- |
| Any code | This file §2–§3 (design + patterns) |
| Screen | **APP.md** row for that route |
| Endpoint / DTO | **API.md** (run `check:api` if stale) |
| Product rule | **CONTRACT.md** |

**Truth order:** `check:api` → **API.md** → **CONTRACT** → **APP** → code. Do not invent paths.

### Where code lives

```text
app/(app)/<route>/   RSC pages + loading.tsx
components/ui/       PageHeader, DataGrid, DetailLayout, …
lib/api/* + actions/ Server-only gateway + mutations
lib/query.ts         RSC reads · lib/i18n/ chrome · data/nav.json menu
```

Reads: RSC → `query` (cookies) → `lib/api`. Writes: form → server action → `lib/api` → revalidate.

### Data loading — page-first dynamic (strategy A + B)

| Layer | Responsibility |
| --- | --- |
| **Layout** | Session + pathname + locale only (`requireAdminPortalSession`). |
| **Suspense chrome** | `AppShellReference` — platform banner + language list (`getShellReference` / `unstable_cache`). |
| **Write-freeze (B)** | `ShellPlatformModeNotifier` → `PlatformModeStatePatch` inside `PlatformModeProvider` (streams with banner; page RSC not blocked). |
| **Page** | `loadPageBootstrap` + `Promise.all` + `query()` for route data. |
| **Slow blocks** | Route `loading.tsx` and/or in-page `<Suspense>` (e.g. home dashboard). |

Do **not** await gateway list data in the layout. Segment `app/(app)/loading.tsx` uses `RouteSkeleton` (home / list / detail via `x-pathname`); gold lists may add `ListRouteLoading` beside `page.tsx`. **Stamp core lists** (`stamps/orders`, `stamps/batches`, `inventory`): header + org scope first, grid in `<Suspense>` via `components/stamps/*PageContent.tsx`; org picker deduped in `lib/stamps/scope-organizations.ts`. Full matrix: `.cursor/rules/egms-admin-rsc-auth-qa.mdc`.

### Copy-paste starters

**Page (polish):**

```text
@docs/APP.md @app/(app)/devices/page.tsx
Confirm page 17 — polish only
Must: phone grid + i18n. Won’t: API changes.
Brief ≤10 bullets. No code until Go.
```

**Tiny fix (skip brief):**

```text
@lib/i18n/en.ts Fix missing key for officerDevices.title — en + am.
```

### Size → model (optional)

| Size | Example | Model |
| --- | --- | --- |
| **S** | FIX mode | Fast |
| **M** | PAGE polish / one form bug | Fast / default |
| **L** | PAGE A+B+C | Default+ |
| **XL** | WAVE multi-route | Strongest — brief first; split by route if needed |

### First week (onboarding)

1. `npm run dev` · skim §2 here · run `check:ui`
2. One **`Confirm page NN — polish only`** → **Go**
3. `check:api` · skim **API.md** for your routes
4. One **`— align only`** if drift showed up
5. One full **`Confirm page NN`**

---

## 1. Stack & repo

| Area | Choice |
| --- | --- |
| Framework | **Next.js 16** App Router — read `node_modules/next/dist/docs/` when APIs differ |
| UI | **React 19**, **Tailwind 4**, tokens in [`app/globals.css`](../app/globals.css) |
| Auth | **oidc-client-ts**, httpOnly cookies (`egms_at`, `egms_rt`), no tokens in `localStorage` |
| API | [`lib/api/*`](../lib/api), reads [`lib/query.ts`](../lib/query.ts), writes server actions |
| i18n | [`lib/i18n`](../lib/i18n), `t(locale, key)`; locale `en` \| `am` in `egms_locale` |
| Charts | recharts on dashboard only |

### Setup

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:5001 (see scripts/dev.mjs)
```

Required env: `EGMS_API_SERVER_URL` / `EGMS_API_BASE_URL`, `NEXT_PUBLIC_OIDC_*`, `NEXT_PUBLIC_APP_ORIGIN`.

### Quality gates

| Script | When |
| --- | --- |
| `npm run check:ui` | Every UI slice / before merge |
| `npm run check:api` | Gateway reachability; **regenerates `docs/API.md`**; run when contracts or `lib/api` paths change |
| `npm run check:keycloak` | Auth / OIDC config changes |
| `npm run build` | Before merge |

---

## 2. Design system (this repo)

Visual SSOT: [`app/globals.css`](../app/globals.css). No hex/rgb in `.tsx`. No `zinc`/`slate`/`neutral` palettes.

### Tokens & utilities

- Colors: `--brand`, `--ink`, `--surface-*`, semantic `--success` / `--warning` / `--error`
- Layout: `--bp-*`, `--touch`, `--page-stack-gap`, `--radius-card`
- Classes: `.btn`, `.field`, `.card`, `.badge`, `.label`, `bg-surface`, `text-ink`, `border-hairline`
- Primary button text: `--on-brand`, not ad-hoc white

### Platform packages (cross-portal)

EGMS shares one visual language across **egms-admin**, **egms-tax**, **egms-org**, mobile.

```text
@egms/tokens  →  @egms/ui  →  @egms/ui-patterns  →  apps (routes, lib/api, domain)
```

| Decision | Detail |
| --- | --- |
| Owner repo | Standalone **`egms-design-system`** (private npm `@egms/*`) |
| Phase 0 | Ship `@egms/tokens` from admin `globals.css` |
| Phase 1–2 | Extract Button, Field, PageHeader, `DetailLayout` during **Track C** slices |
| Rule | No copy-paste `globals.css` across repos; no new one-off buttons — extend DS or open DS PR |
| Admin role | Reference implementation; extract winners on upgrade, do not fork styling in other apps |

### Design principles

| Principle | Practice |
| --- | --- |
| One visual language | Same header, grid, detail, badges on every domain |
| Content over chrome | One primary surface per page |
| Workflow in aside | Transitions in `LifecycleAside`; overview in main |
| Honest state | `PageFailure` / `SectionFailure` — not fake empty lists |
| Bilingual | Chrome `t()`; data `BilingualField` / `BilingualName` |
| Token-only styling | No parallel colors in components |

### Page anatomy

**List:** `PageHeader` → `PageListShell` → `DataGrid` (`LIST_GRID_FEATURES` from `lib/nested-grid.ts`).

**Detail:** `PageHeader` → `DetailLayout` → main `DetailPanel` + `DetailFieldGrid`; aside `LifecycleAside`.

**Gold route copies (match structure, don’t redesign):**

| Pattern | Reference |
| --- | --- |
| List | `app/(app)/catalog/page.tsx`, `app/(app)/facilities/page.tsx` |
| Detail | `app/(app)/organizations/[id]/page.tsx` (`DetailLayout`, `LifecycleAside`, nested grids, workflow aside) |

**Create/edit:** grid `CreateModal` + `MutationForm` preferred over one-off forms.

**Grid presets:**

```ts
import { LIST_GRID_FEATURES, NESTED_GRID_FEATURES } from "@/lib/nested-grid";
```

### Component catalog (use, don’t fork)

| Area | Components |
| --- | --- |
| Layout | `PageHeader`, `PageListShell`, `ListPagePanel`, `TabRail`, `PageListTabNav`, `DetailLayout`, `DetailPanel`, `LifecycleAside`, `ListSection` |
| Data | `DataGrid`, `CreateModal`, `StatusBadge`, `BilingualName`, `OrganizationScopeFilter` |
| Forms | `MutationForm`, `WorkflowForm`, `ConfirmForm`, `Field`, `BilingualField`, `GeographyFields`, `Dropdown` |
| Feedback | `PageFailure`, `SectionFailure`, `ForbiddenState`, `PageEmptyState`, route skeletons |
| Buttons | `components/ui/Button.tsx` — one primary per panel; destructive + confirm |

Domain forms live in `components/forms/*`.

### Responsive (`--bp-*`)

| Range | Expected |
| --- | --- |
| ≤ `--bp-phone-max` | Drawer nav; no page-level horizontal scroll; `.table-scroll`; header stacks |
| ≥ `--bp-tablet-min` | Desktop shell; aside layouts |
| Controls | ≥ `--touch` on phone (`.btn`, `.field`) |

Navigation must not be **sidebar-only** (`hidden md:flex` without drawer).

### States

| State | List | Detail |
| --- | --- | --- |
| Loading | `loading.tsx` / `Suspense` | `DetailRouteLoading` |
| Error | `PageFailure` | `PageFailure` or `notFound()` |
| Empty | `PageEmptyState` (valid zero rows) | aside empty copy |
| Success | revalidate / redirect | same |

### Anti-patterns

- English-only chrome or `nameEn`-only forms
- Raw `<table>` styling on new pages
- `.catch(() => [])` on primary lists
- Destructive actions without confirm / `reason` when DTO requires
- Icon buttons without `aria-label`
- Mutation API errors in inline `FormErrors` — use `ActionFeedback` / `useActionToast` (toast only)
- Replacing Nest/gateway **`message`** with generic connection copy — pass `ApiError.message` / `apiErrorState` through to toast or `PageFailure`

---

## 3. Mandatory checklist (pre-merge)

### Theme

- [ ] Tokens from `globals.css` only
- [ ] Shared classes (`.btn`, `.field`, `.card`)

### i18n & data

- [ ] Chrome via `t(locale, key)`; EN/AM keys in sync
- [ ] `BilingualField` for `nameEn`/`nameAm`; lists use `BilingualName`
- [ ] Geography options show EN + AM

### API & security

- [ ] Status actions match OpenAPI — no invented states
- [ ] Mutations only in `lib/api` + server actions; httpOnly cookies
- [ ] Destructive: confirm + `reason` when allowed

### Data fetching

- [ ] Reads: `query` / `queryRecord` / `queryPublic`
- [ ] Primary failure → `PageFailure`; secondary → `SectionFailure`
- [ ] Mutations: `runMutation` / `MutationForm` with pending + errors
- [ ] New routes: loading UI (`loading.tsx` or `Suspense`)

### Accessibility

- [ ] Visible labels (not placeholder-only)
- [ ] Focus ring uses brand token

### Verify

```bash
npm run check:ui
npm run build
```

Resize **phone → tablet → desktop**: login, overview, one list, one bilingual form, one destructive confirm.

---

## 4. Agile delivery

### Why page-by-page (`Confirm page NN`)

One sidebar route at a time until **every** page meets the same bar:

1. **Backend SSOT** — page-scoped `lib/api` + actions mirror the gateway; business rules and states come from **API.md** / **CONTRACT**, not the UI layer.
2. **Consistent UI/UX** — shared list/detail shell, design tokens, bilingual chrome and data.
3. **Speed** — fewer round-trips, parallel RSC reads, route loading UI; no fake “empty” while the gateway failed.
4. **Errors** — `PageFailure` / `SectionFailure` for reads; mutation feedback via **toast** with gateway messages.

### Tracks per **`Confirm page NN`**

| Track | Delivers |
| --- | --- |
| **A — Align** | SSOT: endpoints, DTOs, permissions, lifecycle; **APP** / **CONTRACT** updated when behavior shifts |
| **B — Refactor** | Speed + structure in scope: `PageListShell`, dedupe `lib/api`, remove dead paths, trim fetch waterfalls |
| **C — Polish** | UI/UX consistency: tokens, i18n, responsive `--bp-*`, gold page patterns, design checklist |

### Principles

- Vertical slice: one nav item’s list + detail + API module
- SSOT first: update **CONTRACT** (+ **APP**) before coding when contracts move
- Boy scout **bounded** to the slice — no drive-by refactors
- Brief before bytes: MoSCoW in brief; no code until confirm

### Definition of done (slice)

- [ ] **SSOT:** endpoints/DTOs/lifecycle match **API.md** + Effective **CONTRACT**; no invented client business logic
- [ ] **Speed:** list/detail reads use `query` patterns; loading UI present; no redundant awaits in touched `page.tsx`
- [ ] **Errors:** primary failure → `PageFailure`; partial → `SectionFailure`; mutations use toast, not inline form error blocks
- [ ] **UI/UX:** tokens, i18n EN/AM, responsive pass on this page; matches gold list/detail references
- [ ] B: no new duplication in scope
- [ ] **APP.md** gaps updated if gateway still missing routes
- [ ] `check:ui` (+ `check:api` if API paths changed)

### Refactor rules

1. Prefer existing patterns over new abstractions.
2. Extract shared only when duplicated in slice or ≤30 lines immediate reuse.
3. Delete dead code in scope when Align proves unreachable.

### Priority events

| Event | Action |
| --- | --- |
| Backend **update N** | Paste `Sync wave` → merge **CONTRACT** topic table + **Incoming updates** → `check:api` |
| Pivot page | `Pivot page MM` — log current page state |
| Unknown gateway | Spike brief; gap banner in UI, no fake data |

---

## 5. Deploy & ops

**Quick path:** `source scripts/deploy-config.sh && ./scripts/deploy-remote.sh`

| Host | Role |
| --- | --- |
| App server (e.g. 102.213.70.114) | `npm run build` + `next start` (**3001** behind nginx **80**) |
| Gateway (e.g. 102.203.227.98) | API `:3000`, Keycloak `:8082` |

| Artifact | Path |
| --- | --- |
| Production env template | [`scripts/deploy-env.production.example`](../scripts/deploy-env.production.example) |
| Nginx reverse proxy | [`scripts/nginx-egms-admin.conf.example`](../scripts/nginx-egms-admin.conf.example) |

Upload env once: `scp -P 2218 scripts/deploy-env.production.example egms@HOST:~/apps/egms-admin/.env.local`

Keycloak: client `egms-admin` needs callback + silent-renew URIs matching `NEXT_PUBLIC_APP_ORIGIN`.

Do not commit `.env.local` or passwords. HTTPS admin requires **https** Keycloak authority in browser.

---

## 6. Changelog

| Date | Change |
| --- | --- |
| 2026-11-09 | Merged DEV_CHECKLIST, WORKFLOW, AGILE_DELIVERY, UIUPGRADE, PLATFORM_UI into DEVELOP.md |
| 2026-11-09 | Deploy examples → `scripts/*.example`; removed `docs/_archive/` |
| 2026-11-09 | §0 newbie workflow; programme portal docs moved out of `docs/` |
