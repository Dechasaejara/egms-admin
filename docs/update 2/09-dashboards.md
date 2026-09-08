# Dashboards

Three **separate** home APIs. Do not call one and hide fields in the UI. The server refuses the wrong persona with **403**. Field officers have no dashboard here; they use their assignment and inspection queues.

Isolation is enforced twice: `@Roles` on the route, and the same role check inside the service after `AuthorizationService.resolve()` (live DB roles and memberships, not the JWT snapshot).

## Who may call what

| Endpoint | Seeded role | Permission | Anyone else |
| --- | --- | --- | --- |
| `GET /dashboard/organization` | `org_admin` only | `organization:read` | **403** (`tax_authority`, `super_admin`, `field_officer`, citizen) |
| `GET /dashboard/tax` | `tax_authority` only | `report:read` | **403** including `super_admin` and `org_admin` |
| `GET /dashboard/admin` | `super_admin` only | `admin:system` | **403** including `tax_authority` and `org_admin` |

`super_admin` has `report:read` and `organization:read`, but **not** the `tax_authority` or `org_admin` roles, so they cannot load tax or org homes. `field_officer` often has SYSTEM scope for inspections; SYSTEM scope does **not** unlock these dashboards.

No query parameter selects another organization. The org dashboard uses memberships loaded from the database. A client-sent `organizationId` is ignored because it is not accepted.

## Prerequisites

Authenticated user with `mustChangePassword !== true`. Call `POST /auth/me` first and route the app by `data.roles`:

- `org_admin` → organization portal home
- `tax_authority` → tax home
- `super_admin` → admin home
- `field_officer` → field queues (`GET /compliance/officer/field-assignments`, inspections, verify) — do not call `/dashboard/*`

If a user has more than one of these roles (should not happen in seed), each endpoint still returns only that persona’s payload.

## Organization portal — `GET /dashboard/organization`

One card per **active membership**. Aggregates always use `where: { organizationId: <membership id> }`.

Includes:

- Own org identity: code, legal names, **own** TIN, `status`, `kycStatus`
- `attention[]` next steps for **this** org (KYC, submit registration, no facility/product/license, rejected orders)
- Counts by status: facilities, products, license applications, licenses (plus `expiringSoon` in 30 days), stamp orders, stamp inventory, stamp returns, members (**counts only**)
- Scan counts last 7 / 30 days where `verificationRequest.organizationId` is this org
- Latest stamp orders and returns (numbers and status, **not** UIDs)

Does **not** include: other organizations, national totals, compliance alerts/cases, inspections, enforcement, field officers, citizen reports, UID policy templates/regex, audit events, member emails/phones, other orgs’ TINs, scan maps, investigation findings.

Empty membership → **403** `No organization membership for this dashboard` (never an empty national payload).

Suggested UI: attention list as the primary CTA; status chips; recent orders table; do not render keys that are absent.

## Tax authority — `GET /dashboard/tax`

National work queues. Taxpayer identity on queue rows is limited to `id`, `organizationCode`, `legalNameEn`, `legalNameAm`, `tin` (tax already looks up TIN).

Queues (count + up to 8 oldest/newest items where listed):

| Key | What |
| --- | --- |
| `kycReview` | `kycStatus = PENDING` |
| `registrationApproval` | org `PENDING_VERIFICATION` |
| `productApproval` | products `PENDING_APPROVAL` |
| `licenseReview` | applications in review states |
| `stampOrderReview` | orders `SUBMITTED` / `UNDER_REVIEW` |
| `stampReturnReview` | count of `REQUESTED` returns (no UID list) |
| `facilityApproval` | facilities still `APPLICATION` |
| `alerts` | open/ack/under review/escalated |
| `cases` | open investigation / inspection / enforcement |
| `inspections` | planned / scheduled / in progress (facility name + officer name, no findings) |
| `enforcement` | count of proposed/approved/active |
| `fieldAssignments` | assigned / in progress (officer name, no coverage coordinates) |
| `citizenReports` | count of received/triaged |

`national`: organization counts by status, field-officer counts by status, licenses expiring in 30 days, verification last 7 days (totals + channel, **no** geo points or device ids).

Does **not** include: UID `template` / `validationRegex`, password material, user sessions, org member rosters, KYC document fields / `kycNotes`, inspection findings, enforcement amounts, stamp UID strings, admin audit metadata.

Suggested UI: queue cards with counts; open the matching existing workflow (org KYC, license approve, stamp approve, alerts, inspections). Do not put this JSON on the org portal or admin shell.

### Trend charts (snapshots)

For 30-day charts (verification volume, invalid rate, open alerts/cases), use **`GET /dashboard/tax/analytics`** — reads nightly `DashboardMetricSnapshot` rows, not live table scans.

For CSV exports (regional verification summary, compliance rollup), use async reports — [14-reporting-and-analytics.md](14-reporting-and-analytics.md).

Drill-down from a queue row or chart point → `GET /search` with the relevant category filter.

## Platform admin — `GET /dashboard/admin`

Platform operations. Counts, not taxpayer investigation.

- Users by `userType` and `status` (no emails), active session count
- Organization **counts** by status (no TIN list, no KYC queue)
- UID policies by status + recent policies (`id`, `code`, `version`, names, `status` only)
- National stamp inventory counts by status (admin runs allocate/deliver/affix)
- UID generation batch counts; failed batches (id, request id, reason, quantity)
- Audit events last 24 hours: total + by outcome (not event metadata / IP / actor)

Does **not** include: KYC/registration/license/stamp-order queues, alerts, cases, inspections, enforcement, citizen reports, verification geo, field-officer PII, UID templates, taxpayer TIN lists.

Suggested UI: user/session health, UID policy status, failed generation list, link to `GET /admin/audit-events` for drill-down. Pending KYC belongs on the tax dashboard.

## Failures

- **401** missing token
- **403** wrong role, or org user with no membership
- Do not treat 403 as “empty dashboard”

## Not in this API

Asynchronous reporting projections, CSV export, jurisdiction map drill-down, payments, trace/production live tiles, field-officer home.
