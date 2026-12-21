# EGMS Admin — Agent entry

In-place refactor of this live console. Do not scaffold a second admin app.

**Domain language:** [`GLOSSARY.md`](./GLOSSARY.md)

**Folder rules:** [`.cursor/rules/`](./.cursor/rules/) — always-on `contract` · glob-scoped `app` · `features` · `lib` · `ui`

**Skills (on demand):** `egms-admin-slice` · `egms-admin-parity` · `egms-admin-foundation` · `egms-admin-review` · `egms-admin-engineering` (locks + `Nextjs_engineering.md`)

**Page/component style:** [`features/FEATURE-TEMPLATE.md`](./features/FEATURE-TEMPLATE.md) — locked on `/users` list and `/users/[id]` detail. Web vitals: root `components/WebVitals.tsx` (dev log).

**Refactor map:** [`MIGRATION.md`](./MIGRATION.md) — Phase A locks shared grammar; then one domain loop at a time (organizations first). Human names the next slice.

**API truth:** sibling `egms-docs`. Every request matches that contract: endpoints, query params, fields, enums, status values, `page`/`limit`, and `/auth/me` permission codes. Lock those values with tests and run them. Lists send `page` + `limit`. Mutations authorize from `/auth/me` permission codes. Framework mechanics: installed `node_modules/next/dist/docs/` over opinion `.md` files.

**ADRs:** [`docs/adr/`](./docs/adr/).

Preserve the Next.js auto-injected blocks below; `next dev` may restore them if removed. Commit `AGENTS.md` with related work to keep the tree clean.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
