# Super Admin console

`super_admin` only (`admin` login). Permission `admin:system` on every route below. Tax, org, and field officers get **403**.

UID policies and verification risk thresholds already exist (`GET/PATCH /admin/verification-risk-config`, `/admin/uid-policies…`). This document is the rest of the console. User administration uses `GET/POST /users…` (`user:*`). Audit log: `GET /admin/audit-events`.

## User administration

Permission: `user:read` to list/detail; `user:manage` for status, roles, unlock, session revoke. Seeded `super_admin` has both.

| Method | Path | Actor | Result |
| --- | --- | --- | --- |
| `GET` | `/users` | `user:read` | Paginated users — includes `accountProvider`, `failedLoginCount`, `lockedUntil` |
| `GET` | `/users/:id` | `user:read` | Profile, roles, org memberships, active devices |
| `POST` | `/users/:id/activate` | `user:manage` | `status → ACTIVE`; clears local login lock |
| `POST` | `/users/:id/suspend` | `user:manage` | `status → SUSPENDED` |
| `POST` | `/users/:id/unlock-login` | `user:manage` | Clears `failedLoginCount` and `lockedUntil` (**LOCAL only**) |
| `POST` | `/users/:id/roles` | `user:manage` | Assign roles `{ "roleIds": ["uuid"], "organizationId?": "uuid" }` |
| `DELETE` | `/users/:id/roles/:roleId` | `user:manage` | Remove role assignment |
| `DELETE` | `/users/:id/sessions` | `user:manage` | Revoke all refresh sessions (local auth) |

### Local vs Keycloak accounts

| `accountProvider` | Login path | Admin unlock |
| --- | --- | --- |
| `LOCAL` | `POST /auth/login` (hybrid/dev) | Use **Unlock login** or **Activate** |
| `OIDC` | Keycloak redirect (production) | **400** on unlock — use Keycloak Admin Console |

After **5 failed local passwords**, EGMS sets `lockedUntil` (~30 minutes). **429** from rate limiting is per IP and expires within ~1 minute — unlock does not clear Redis throttler keys.

Unlock success body:

```json
{
  "id": "uuid",
  "username": "org.admin",
  "accountProvider": "LOCAL",
  "failedLoginCount": 0,
  "lockedUntil": null,
  "updatedAt": "2026-09-09T08:00:00.000Z",
  "wasLocked": true
}
```

Enable **Unlock login** when `failedLoginCount > 0` or `lockedUntil` is in the future. Show Keycloak help text for `accountProvider: OIDC`.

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

## Excise tariff schedule

Effective-dated national rates by goods category. Used when a product has no explicit `exciseRate` and when computing stamp order line totals.

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/admin/excise-tariffs` | Active tariffs (pass `?includeInactive=true` for all) |
| `POST` | `/admin/excise-tariffs` | Create tariff row |
| `PUT` | `/admin/excise-tariffs/:id` | Update rate or effective window |

Create body:

```json
{
  "goodsCategoryId": "<uuid>",
  "rate": 0.4,
  "effectiveFrom": "2026-01-01T00:00:00.000Z",
  "effectiveTo": null,
  "status": "ACTIVE"
}
```

Seeded category codes and rates: `TOBACCO` 0.75, `BEER` 0.40, `WINE` 0.35, `SPIRITS` 0.50, `ALCOHOL` 0.45 (from 2026-01-01).

## Compliance rules (general)

Verification scan thresholds remain on `GET/PATCH /admin/verification-risk-config` (`verification:configure`). Super admin can manage all rules including that one via:

| Method | Path | Result |
| --- | --- | --- |
| `GET` | `/admin/compliance-rules` | All rules (`?category=VERIFICATION` optional) |
| `GET` | `/admin/compliance-rules/:code` | One rule |
| `PUT` | `/admin/compliance-rules` | Upsert by `code` |
| `PATCH` | `/admin/compliance-rules/:code/enabled` | `{ "enabled": false }` |

Upsert body:

```json
{
  "code": "VERIFICATION_SCAN_ANOMALY",
  "name": "Verification scan anomaly",
  "category": "VERIFICATION",
  "severity": "HIGH",
  "expression": {
    "scanCountThreshold": 20,
    "scanCountWindowMinutes": 1440,
    "distanceThresholdKm": 50,
    "travelWindowMinutes": 60,
    "maxTravelSpeedKmh": 500,
    "severity": "HIGH"
  },
  "enabled": true
}
```

**Runtime effect:** `VERIFICATION_SCAN_ANOMALY` is evaluated on every verify scan when `business.compliance` and feature flag `verification.risk.enabled` are on. Other rule codes are stored for future evaluators.

## Feature flags

`GET /admin/feature-flags`  
`PUT /admin/feature-flags`  
`POST /admin/feature-flags/:id/status`

Seeded keys and runtime effect:

| Key | Default | Effect when disabled |
| --- | --- | --- |
| `stamp.payment.required` | ENABLED | Submit goes straight to `SUBMITTED` (skips `PAYMENT_PENDING`) |
| `verification.risk.enabled` | ENABLED | Scans skip anomaly detection |
| `public.verification` | ENABLED | `POST /public/verify` returns **503** |
| `licensing.renewal.online` | ENABLED | `POST /licenses/:id/renew` returns **409** |
| `erp.integration` | ENABLED | UI-only until ERP module exists |
| `edge.gateway` | ENABLED | UI-only until edge module exists |
| `ussd.verification` | DISABLED | UI-only until USSD channel exists |

`status`: `ENABLED` | `DISABLED` | `ROLLOUT`. Changes apply within ~60s (in-process cache).

## System configuration and rollback

Seeded keys:

| Key | Value shape | Runtime effect |
| --- | --- | --- |
| `business.stampOrder` | `{ approvalRequired, paymentRequired, paymentTimeoutHours, currency }` | Stamp order submit/approve/review gates; order pricing currency |
| `business.licensing` | `{ defaultTermYears, autoApprovalEnabled, expiryWarningDays, expireJobEnabled }` | License term on approve; auto-approve on submit; expiry jobs |
| `business.compliance` | `{ autoAlertEnabled, verificationRiskEnabled }` | Verification risk + alert creation |
| `retention.auditDays` | `{ days }` | Target only — purge worker not implemented |
| `retention.verificationDays` | `{ days }` | Target only |
| `retention.notificationDays` | `{ days }` | Target only |

| Method | Path |
| --- | --- |
| `GET` | `/admin/system-config` |
| `PUT` | `/admin/system-config` |
| `GET` | `/admin/system-config/:key/revisions` |
| `POST` | `/admin/system-config/:key/rollback/:version` |

`PUT` writes a revision of the previous value, then increments `version`. Rollback restores that snapshot. Env vars (`STAMP_ORDER_*`, `LICENSE_AUTO_APPROVAL_ENABLED`, etc.) apply only when the DB key is missing.

### Stamp order flow with config

1. Org creates order — line totals use product `exciseRate` or category tariff.
2. Org submits — if `business.stampOrder.paymentRequired` **and** flag `stamp.payment.required`: status → `PAYMENT_PENDING`; else → `SUBMITTED`.
3. Tax starts review — blocked from `SUBMITTED` when payment is required (needs `PAYMENT_VERIFIED`).
4. Tax approves — if `approvalRequired`: only from `UNDER_REVIEW` or `PAYMENT_VERIFIED`; else also from `SUBMITTED`.

### Licensing flow with config

- Approve sets `expiresAt = issuedAt + defaultTermYears`.
- If `autoApprovalEnabled`: submit → auto review + approve (creates license immediately).
- Cron `license.expire` (02:00 Addis) sets `ACTIVE` → `EXPIRED` when past `expiresAt` (if `expireJobEnabled`).
- Cron `license.expiryReminder` (03:00) writes audit batch metadata for licenses expiring within `expiryWarningDays` (notifications not sent yet).

## Workflows

`GET/PUT /admin/workflows` stores a JSON definition (`code`, `entityType`, `definition`).  
`GET /admin/workflow-instances` lists instances if any exist.

There is **no** workflow engine that advances stamp/license states from these records. Domain status APIs remain the source of truth.

## Jobs

`GET/PUT /admin/job-schedules` — cron + timezone stored.

**Executed in API process** (Nest `@Cron`, timezone `Africa/Addis_Ababa`):

| `jobCode` | Schedule | Action |
| --- | --- | --- |
| `license.expire` | `0 2 * * *` | `ACTIVE` → `EXPIRED` when `expiresAt` passed |
| `license.expiryReminder` | `0 3 * * *` | Audit log for licenses expiring within warning window |
| `stamp.order.paymentTimeout` | `0 * * * *` | `PAYMENT_PENDING` → `CANCELLED` after `paymentTimeoutHours` |

Disable a job with `PUT /admin/job-schedules` `{ "jobCode": "license.expire", "enabled": false, "cron": "0 2 * * *" }`.

`GET /admin/report-jobs` — queue.  
`POST /admin/report-jobs/:id/cancel` — `QUEUED`/`RUNNING`/`FAILED` → `CANCELLED`. Completed jobs **409**.

`POST /admin/storage/cleanup-expired` — marks expired `PENDING` stored-object uploads as `FAILED` (batch of 500). Not on a schedule yet. See [11-storage-and-uploads.md](11-storage-and-uploads.md).

## Providers

`GET/PUT /admin/external-systems` (`type`: `SMS_PROVIDER`, `EMAIL_PROVIDER`, `FAYDA`, …).  
`PUT /admin/external-systems/:id/credentials` `{ "credentialType": "api_key", "secretRef": "vault:sms/prod" }`.

List returns credential metadata (type, active, dates) **without** `secretRef`.

## Notification templates

`GET/PUT /admin/notification-templates` — bilingual via `languageId`. Sending notifications is not implemented.

## Already documented elsewhere

- UID policies: [05-stamps-and-uid.md](05-stamps-and-uid.md)
- Verification risk (tax authority): [06-verification-and-compliance.md](06-verification-and-compliance.md)
- Field officers (tax onboarding): [07-field-officer-onboarding.md](07-field-officer-onboarding.md)
- Admin home: [09-dashboards.md](09-dashboards.md)
- Product excise default from tariff: [03-facilities-and-products.md](03-facilities-and-products.md)

## Failures

- **403** wrong role
- **404** unknown id/key/code
- **400** unlock-login on OIDC user (use Keycloak)
- **409** system role delete, `admin:system` stripped, job already completed, system language inactivated, renewal disabled, stamp payment/review gate
- **503** public verification disabled

## Suggested UI

Console sections: Users (list, activate/suspend, unlock local login, roles) · Roles · Reference data · Excise tariffs · Compliance rules · UID policies · Risk thresholds · Feature flags · Config (with revision history) · Providers · Job schedules · Audit.

Confirm rollback on config changes. Never paste API keys into `secretRef` in production logs.
