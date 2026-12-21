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
| [AGENTS.md](./AGENTS.md) | Agent entry — skills, folder rules, Next blocks |
| [GLOSSARY.md](./GLOSSARY.md) | Domain vocabulary |
| [MIGRATION.md](./MIGRATION.md) | In-place refactor status map |
| [Nextjs_engineering.md](./Nextjs_engineering.md) | Deep engineering (via skill `egms-admin-engineering`) |

API contracts: sibling `egms-docs`. Endpoint catalog: `npm run check:api` (local `docs/API.md`, often gitignored). SSOT in code: `lib/api/*`.

## Verify

```bash
npm run verify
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
- Users, roles, sessions
- Audit events and reference data browsers

Production-run and dedicated reporting APIs are not on the gateway yet; those pages use stamp transitions and list counts.

Remote deploy: `source scripts/deploy-config.sh && ./scripts/deploy-remote.sh`
