# Verification, scan intelligence, and compliance triage

This workflow starts with an anonymous or field-officer QR scan. Every accepted scan is recorded with its channel, timestamp, optional coordinates, optional frontend `deviceId`, IP address, and result.

The API labels anomalies `COUNTERFEIT_SUSPECTED`; this is a risk signal, not a final legal counterfeit determination.

## Prerequisites

- The scanned UID should belong to an `ACTIVATED` or `IN_MARKET` stamp with `CONFIRMED` verification status for an `AUTHENTIC` result.
- Public users need no account.
- A field officer must have an `ACTIVE` user, an active `field_officer` role assignment, and `verification:officer`. Seeded accounts: `field_officer` and `field_officer_2`.
- Tax users use the seeded `tax_authority` role for triage, assignment, analytics, and threshold administration.
- The default risk rule is seeded as `VERIFICATION_SCAN_ANOMALY`.

The frontend-provided `deviceId` is an opaque scan correlation value. It is stored but is not yet cryptographically attested through the device registry.

## Implemented flow

```text
anonymous scan
  → VerificationRequest + VerificationResult
  → safe public response

approved field officer scan
  → VerificationRequest + VerificationResult
  → regulatory detail + last 25 scans

excessive scans or implausible travel
  → COUNTERFEIT_SUSPECTED
  → ComplianceAlert OPEN
  → ACKNOWLEDGED
  → ESCALATED + ComplianceCase OPEN
  → assigned officer + INVESTIGATION
  → RESOLVED
  → CLOSED

citizen suspicious report
  → RECEIVED
  → optional linked ComplianceAlert
  → TRIAGED / LINKED_TO_CASE / RESOLVED / DISMISSED
```

## 1. Anonymous public scan

`POST /public/verify` is public and limited to 20 requests per minute per throttler key.

```json
{
  "identifier": "https://verify.example/scan?uid=ET-UID-0001",
  "channel": "CITIZEN_MOBILE",
  "latitude": 9.0192,
  "longitude": 38.7525,
  "deviceId": "frontend-installation-id"
}
```

`channel` is optional and only `WEB` or `CITIZEN_MOBILE` is accepted as a public channel. Coordinates and `deviceId` are optional.

The identifier may be a raw UID, an `EGMS:` value, or a URL whose `uid` query parameter or final path segment contains the UID. The API normalizes it before lookup.

Public response data contains:

- `publicReference`
- `result`, `confidence`, localized safe message
- scan timestamp
- company public names
- product and brand public names
- goods category
- stamp expiry date
- `reportRecommended`

It does not expose database UUIDs, facility detail, batch/order data, scan history, IP address, or other regulatory intelligence.

Possible results:

- `AUTHENTIC`
- `PROVISIONAL`
- `UNCONFIRMED`
- `INVALID`
- `REVOKED`
- `SUSPENDED`
- `COUNTERFEIT_SUSPECTED`
- `NOT_FOUND`
- `EXPIRED`

## 2. Field-officer scan

`POST /field/verify`

- Permission: `verification:officer`
- Roles: `field_officer`, `tax_authority`, or `super_admin`
- Actor: authenticated active regulatory user

```json
{
  "identifier": "ET-UID-0001",
  "latitude": 8.9806,
  "longitude": 38.7578,
  "deviceId": "managed-field-app-installation"
}
```

The response additionally includes:

- UID, stamp lifecycle and verification statuses
- issue, delivery, affix, activation, in-market and expiry timestamps
- batch number
- organization, product, category, and facility regulatory details
- calculated risk reasons and movement values
- total scan count in the configured window
- the latest 25 scan timestamps, coordinates, channels, device IDs, users, and results

Use a separate regulatory detail screen. Never render this DTO in the anonymous public UI.

## 3. Risk configuration and analysis

Anomaly evaluation runs synchronously for every scan when all of the following are on:

- Feature flag `verification.risk.enabled`
- System config `business.compliance.verificationRiskEnabled`
- System config `business.compliance.autoAlertEnabled`
- Compliance rule `VERIFICATION_SCAN_ANOMALY` with `enabled: true`

When any gate is off, scans still record but skip anomaly downgrade and alert creation. Disabling public verify uses feature flag `public.verification` (**503** on `POST /public/verify`).

Super admin can also manage rules via `PUT /admin/compliance-rules` ([10-super-admin.md](10-super-admin.md)). Tax authority keeps the dedicated threshold form below.

`EXCESSIVE_SCAN_COUNT` is raised when scans for one normalized UID reach `scanCountThreshold` inside `scanCountWindowMinutes`.

`IMPOSSIBLE_TRAVEL` is raised when the latest geolocated scan is sufficiently far away within the travel window, or the estimated travel speed exceeds the configured maximum.

Admin APIs:

| Method and path | Permission | Seeded roles | Result |
| --- | --- | --- | --- |
| `GET /admin/verification-risk-config` | `verification:configure` | tax, super admin | Current thresholds |
| `PATCH /admin/verification-risk-config` | `verification:configure` | tax, super admin | Rule version incremented |
| `GET /admin/verification-analytics?days=7` | `verification:analytics` | tax, super admin | Counts, channels, reports, map points |

Configuration body:

```json
{
  "scanCountThreshold": 20,
  "scanCountWindowMinutes": 1440,
  "distanceThresholdKm": 50,
  "travelWindowMinutes": 60,
  "maxTravelSpeedKmh": 500,
  "severity": "HIGH"
}
```

The analytics response includes up to 500 recent geolocated scans for a map. It is an operational transactional summary, not the future asynchronous reporting projection.

## 4. Citizen suspicious report

`POST /public/suspicious-reports` is public and limited to 5 requests per minute.

```json
{
  "identifier": "ET-UID-0001",
  "reason": "PACKAGING_MISMATCH",
  "description": "The printed brand differs from the verification result.",
  "channel": "CITIZEN_MOBILE",
  "latitude": 9.0192,
  "longitude": 38.7525,
  "deviceId": "frontend-installation-id",
  "evidenceReference": "<stored-object uuid>"
}
```

Optional photo evidence: upload with `resourceType: SUSPICIOUS_REPORT` while authenticated (same storage flow as [11-storage-and-uploads.md](11-storage-and-uploads.md)), then pass the `objectId` as `evidenceReference`. When the value is a UUID, the API validates that the object is `READY`, uploaded for `SUSPICIOUS_REPORT` or `OTHER`, and not already linked. Non-UUID strings are stored as opaque external references.

Reports with the same normalized identifier and device/IP fingerprint within 24 hours return the existing reference with `duplicate: true`.

The response exposes only `publicReference`, status, received time, and the duplicate flag.

Public status:

`GET /public/suspicious-reports/:publicReference`

The status lookup exposes no internal IDs or report content.

Tax triage:

| Method and path | Permission | Roles |
| --- | --- | --- |
| `GET /compliance/suspicious-reports?status=RECEIVED` | `compliance:read` | tax, super admin |
| `PATCH /compliance/suspicious-reports/:id` | `compliance:inspect` | tax, super admin |

Patch body: `{ "status": "TRIAGED" }`, `LINKED_TO_CASE`, `RESOLVED`, or `DISMISSED`.

## 5. Alert-to-case workflow

Suspicious scan analysis and resolvable citizen reports create or reuse one open alert per stamp and rule.

| Order | Method and path | Permission | Actor | Result |
| --- | --- | --- | --- | --- |
| 1 | `GET /compliance/alerts?status=OPEN` | `compliance:read` | tax/super | Triage queue |
| 2 | `POST /compliance/alerts/:id/acknowledge` | `compliance:inspect` | tax/super | `ACKNOWLEDGED` |
| 3 | `POST /compliance/alerts/:id/escalate` | `compliance:inspect` | tax/super | Alert `ESCALATED`, case `OPEN` |
| 4 | `POST /compliance/cases/:id/assign` | `compliance:inspect` | tax/super | Case `INVESTIGATION` |
| 5 | `GET /compliance/officer/cases` | `compliance:inspect` | assigned field officer | Own assignments |
| 6 | `POST /compliance/cases/:id/resolve` | `compliance:inspect` | assignee/tax/super | Case and alert `RESOLVED` |
| 7 | `POST /compliance/cases/:id/close` | `compliance:enforce` | tax/super | Case and alert `CLOSED` |

Before assignment, onboard or select an `ACTIVE` officer through the [field officer onboarding workflow](07-field-officer-onboarding.md). Officers who are on leave, suspended, or deactivated cannot be assigned.

Assignment body:

```json
{ "officerUserId": "<active field officer UUID>" }
```

Resolution body:

```json
{ "resolution": "Physical inspection confirmed an authentic product." }
```

An unassigned field officer receives `403` when attempting to resolve another officer's case.

## UI and button enablement

- Public app: scan → result card → show “Report suspicious marking” when `reportRecommended`.
- Field app: scan → risk banner → stamp details → scan-location timeline/map.
- Tax dashboard: open alerts queue → acknowledge → escalate → assign.
- Field dashboard: show only cases returned by `/compliance/officer/cases`.
- Admin settings: numeric threshold form with confirmation before saving.
- Analytics: total scans, unique UIDs, suspicious count, citizen report count, channel chart, and scan map.

Enable transitions only for the current state:

- Alert acknowledge: `OPEN`
- Alert escalate: `OPEN`, `ACKNOWLEDGED`, or `UNDER_REVIEW`
- Case assign: any non-terminal case
- Case resolve: `INVESTIGATION`, `INSPECTION_REQUIRED`, or `ENFORCEMENT` (no open inspection or enforcement work)
- Case close: `RESOLVED`

Field visits and penalties: [inspections and enforcement](08-inspections-and-enforcement.md).

## Failure modes

- `400`: malformed payload or coordinates
- `401`: field/officer endpoint without a valid token
- `403`: missing role/permission or case not assigned to officer
- `404`: report reference, alert, case, or officer not found
- `409`: invalid alert/case transition
- `429`: public scan/report rate limit exceeded

Location collection must be permission-based in the frontend. If the user declines, omit coordinates; verification still works.
