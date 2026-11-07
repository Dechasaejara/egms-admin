# Super Admin console

`super_admin` only (`admin` login). Permission `admin:system` on every route below. Tax, org, and field officers get **403**.

UID policies and verification risk thresholds already exist (`GET/PATCH /admin/verification-risk-config`, `/admin/uid-policies…`). This document is the rest of the console. Users/sessions stay on `GET/POST /users…` (`user:*`). Audit log: `GET /admin/audit-events`.

## Isolation

Do not put these screens on the tax or org apps. Sensitive config values are returned as `{ "redacted": true }`. Provider credentials accept a **vault reference** (`secretRef`); the raw secret is never stored in a way the list API returns it.

## Roles and permissions

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/admin/roles` | All roles including inactive |
| `GET` | `/admin/roles/:id` | Role + permissions |
| `POST` | `/admin/roles` | Custom role (`isSystem` false) |
| `PUT` | `/admin/roles/:id` | Name/description/permission set |
| `DELETE` | `/admin/roles/:id` | Inactivates. **409** if `isSystem` or still assigned |
| `GET` | `/admin/permissions` | Permission catalog |
| `POST` | `/admin/permissions` | New permission code |

`super_admin` must keep `admin:system` (**409** if you remove it). Seeded roles cannot be deleted.

Assign roles to users with existing `POST /users/:id/roles`.

## Reference data

Public `GET /reference/…` is unchanged (active + currently effective only). Admin lists include inactive rows.

| Method | Path |
| --- | --- |
| `GET` | `/admin/reference/{regions\|zones\|woredas\|kebeles\|goods-categories\|marking-types\|units-of-measure\|languages}` |
| `POST` / `PUT` | `/admin/reference/regions`, `zones`, `woredas`, `kebeles`, `goods-categories`, `units-of-measure`, `languages` |
| `PUT` | `/admin/reference/marking-types/:id` (codes are the seeded enum: `DOMESTIC`, `EXPORT`, `DUTY_FREE`, `SPECIAL`) |
| `POST` | `/admin/reference/regions/:id/status` `{ "status": "INACTIVE" }` |
| `POST` | `/admin/reference/import` JSON upsert |

Create body (region example):

```json
{
  "code": "AA",
  "nameEn": "Addis Ababa",
  "nameAm": "አዲስ አበባ",
  "effectiveFrom": "2026-01-01T00:00:00.000Z",
  "effectiveTo": null,
  "status": "ACTIVE"
}
```

`effectiveFrom` / `effectiveTo` empty means always effective. Public cascade dropdowns hide rows outside that window.

Import (`resource`: `region` | `goods-category` | `unit-of-measure` | `language`):

```json
{ "resource": "region", "rows": [{ "code": "OR", "nameEn": "Oromia", "nameAm": "ኦሮሚያ" }] }
```

Zone/woreda/kebele import needs parent ids — use the single create endpoints. This is JSON upsert, not a file upload.

## Feature flags

`GET /admin/feature-flags`  
`PUT /admin/feature-flags`

```json
{ "key": "field.offline_sync", "status": "DISABLED", "rolloutPercent": 0, "environment": "default" }
```

`status`: `ENABLED` | `DISABLED` | `ROLLOUT`. Flags are stored only; other modules do not read them yet. Use them to hide unfinished UI.

## System configuration and rollback

Seeded keys: `maintenance.mode`, `retention.auditDays`, `retention.verificationDays`, `retention.notificationDays`.

| Method | Path |
| --- | --- |
| `GET` | `/admin/system-config` |
| `PUT` | `/admin/system-config` |
| `GET` | `/admin/system-config/:key/revisions` |
| `POST` | `/admin/system-config/:key/rollback/:version` |

`PUT` writes a revision of the previous value, then increments `version`. Rollback restores that snapshot and writes another revision of the live value. Retention keys are **targets**; no deletion worker runs yet. `maintenance.mode` is `{ "enabled": false, "messageEn": "", "messageAm": "" }` for a banner.

## Workflows

`GET/PUT /admin/workflows` stores a JSON definition (`code`, `entityType`, `definition`).  
`GET /admin/workflow-instances` lists instances if any exist.

There is **no** workflow engine that advances stamp/license states from these records. Domain status APIs remain the source of truth.

## Jobs

`GET/PUT /admin/job-schedules` — cron + timezone stored. **No worker executes the cron.**  
`GET /admin/report-jobs` — queue.  
`POST /admin/report-jobs/:id/cancel` — `QUEUED`/`RUNNING`/`FAILED` → `CANCELLED`. Completed jobs **409**.

## Providers

`GET/PUT /admin/external-systems` (`type`: `SMS_PROVIDER`, `EMAIL_PROVIDER`, `FAYDA`, …).  
`PUT /admin/external-systems/:id/credentials` `{ "credentialType": "api_key", "secretRef": "vault:sms/prod" }`.

List returns credential metadata (type, active, dates) **without** `secretRef`.

## Notification templates

`GET/PUT /admin/notification-templates` — bilingual via `languageId`. Sending notifications is not implemented.

## Already documented elsewhere

- UID policies: [05-stamps-and-uid.md](05-stamps-and-uid.md)
- Verification risk: [06-verification-and-compliance.md](06-verification-and-compliance.md)
- Users / field officers: [07-field-officer-onboarding.md](07-field-officer-onboarding.md) and ` /users`
- Admin home API: [09-dashboards.md](update%202/update%209/09-dashboards.md)
- Admin home UI: [13-admin-dashboard-ui.md](update%202/update%209/13-admin-dashboard-ui.md)

## Console implementation (egms-admin)

Screen routes, permission gates, UI patterns, and gateway gaps for this repository: **[12-admin-console.md](12-admin-console.md)**.

## Failures

- **403** wrong role
- **404** unknown id/key
- **409** system role delete, `admin:system` stripped, job already completed, system language inactivated

## Suggested UI

Console sections: Users · Roles · Reference data · UID policies · Risk thresholds · Feature flags · Config (with revision history) · Providers · Job schedules · Audit.

Hide Execute/Run on job schedules until a worker exists. Confirm rollback. Never paste API keys into `secretRef` in production logs.
