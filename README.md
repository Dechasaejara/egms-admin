# EGMS Admin

Administration console for the Ethiopian Goods Marking System. It talks to the EGMS gateway at `EGMS_API_BASE_URL` (set in `.env.local`).

## Setup

```bash
npm install
cp .env.example .env.local   # if present; otherwise create .env.local
npm run dev
```

Environment:

- `EGMS_API_BASE_URL` — API origin including `/api/v1` (required; see `.env.example`)

Sign in with a gateway user. Access and refresh tokens are stored in httpOnly cookies (`egms_at`, `egms_rt`). Organization context is stored in `egms_org` and switched from the header. UI language (English / አማርኛ) is stored in `egms_locale`.

## Documentation

| Doc | Purpose |
| --- | --- |
| [docs/DEVELOP.md](docs/DEVELOP.md) | **Start here** — newbie workflow, stack, design system, deploy |
| [docs/CONTRACT.md](docs/CONTRACT.md) | Product/API contract; `Sync wave` / `Go` |
| [docs/APP.md](docs/APP.md) | Routes, APIs, gaps |
| [docs/API.md](docs/API.md) | Generated endpoint catalog (`npm run check:api`) |
| [docs/UPGRADE_CHECKLIST.md](docs/UPGRADE_CHECKLIST.md) | Page backlog (`Confirm page NN`) |

New backend waves: merge summaries into **CONTRACT** (*Incoming updates*). Programme portal sync (ops): `npm run doc:submit` — see `scripts/README-doc-portal.md`.

## UI checklist

Before merging UI work, follow [docs/DEVELOP.md](docs/DEVELOP.md):

```bash
npm run check:ui
npm run build
```

Theme tokens live in `app/globals.css`. Chrome copy lives in `lib/i18n`. Bilingual data fields use `BilingualField` / `BilingualName`.

## Roles

The UI exposes all live workflows. The gateway still enforces permissions. Typical types from the API: `PLATFORM_ADMIN`, `TAX_AUTHORITY`, `FIELD_OFFICER`, `ORGANIZATION_USER`.

## What you can do

- Register and review organizations (submit, KYC, approve, suspend, close) and members
- Facilities and products (including approve/reject and variants)
- License applications and issued licenses
- Stamp orders, inventory transitions, UID lookup, returns
- UID serialization policies (validate, preview, activate)

Stamp order 404s, batch vs order ids, and UID generate: [docs/APP.md](docs/APP.md) (Stamps section).

Remote deploy: [docs/DEVELOP.md](docs/DEVELOP.md) § Deploy — `source scripts/deploy-config.sh && ./scripts/deploy-remote.sh`
- Users, roles, sessions
- Audit events and reference data browsers

Production-run and dedicated reporting APIs are not on the gateway yet; those pages use stamp transitions and list counts.
