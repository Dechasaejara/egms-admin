# EGMS Admin — Agent entry

Read [`decissions.md`](./decissions.md) before planning or writing code. It is the single project north star (architecture, file structure, design system, security, performance, and agent delivery loop). Prefer it over `docs/DEV.md` / `docs/EGMS.md` for architecture decisions. Refactor **in this repo** — do not scaffold a second admin app.

**Project rules (cost-optimized):** [`.cursor/rules/`](./.cursor/rules/)
- Always on: `egms-admin-north-star.mdc` only
- By folder: `egms-admin-app` · `features` · `lib` · `ui`

**Deep engineering (on demand):** skill `egms-admin-engineering` → [`Nextjs_engineering.md`](./Nextjs_engineering.md) — not always injected.

**Refactor waves:** [`MIGRATION.md`](./MIGRATION.md).

**Personal skills:** `egms-admin-slice`, `egms-admin-parity`, `egms-admin-foundation`, `egms-admin-review`, `egms-admin-engineering`.

Preserve the Next.js auto-injected blocks below; `next dev` may restore them if removed. Commit `AGENTS.md` with related work to keep the tree clean.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
