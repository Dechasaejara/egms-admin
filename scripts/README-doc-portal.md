# Programme documentation portal sync (ops)

Hosted Word docs (EGMS-DOC-022, 024, …) are updated with **`npm run doc:submit`** (`PORTAL_TOKEN` in `.env.local`, default `PORTAL_URL=http://102.203.227.98:8765`).

**Policy:** Patches must **not** cite `docs/*.md` in uploaded HTML. Reference **code and architecture only** (`README.md`, `app/`, `lib/`, `data/`, `scripts/`, `npm run check:api`). Developer SSOT stays in the repo `docs/` folder and is not linked from programme portal content.

Scripts: `patch-portal-admin-fill-all.mjs`, `patch-portal-docs-admin-continue.mjs`, `patch-portal-doc-022-admin.mjs`.

| Last portal submit | *(not yet run)* |
