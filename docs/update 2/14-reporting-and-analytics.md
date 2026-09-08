# Reporting and analytics

Async reports and nightly metric snapshots complement the live transactional dashboards (`GET /dashboard/*`). Reports never block the API request thread — they enqueue a job and return immediately.

## Permissions

| Permission | Seeded roles | Purpose |
| --- | --- | --- |
| `report:read` | `tax_authority`, `super_admin`, `org_admin` | List definitions, poll jobs, analytics |
| `report:create` | `tax_authority`, `super_admin`, `org_admin` | Enqueue report jobs |

## Report definitions (seeded)

| Code | Audience | Purpose |
| --- | --- | --- |
| `stamp.lifecycle_summary` | tax | Stamp counts by lifecycle status |
| `stamp.orders` | tax | Orders submitted in a date range |
| `verification.summary` | tax | Scan volume by channel and result |
| `compliance.summary` | tax | Alerts, cases, enforcement counts |
| `organization.activity` | tax | Org status summary + registrations |
| `production.volume` | tax | Production runs in a date range |
| `org.stamp_usage` | org_admin | Own org stamp inventory by status |

List: `GET /reports/definitions`

## Run a report (async)

**POST** `/reports/:code/run`

Permission: `report:create`. Role must match `requiredRole` on the definition (or system scope).

```json
{
  "parameters": {
    "from": "2026-08-01",
    "to": "2026-08-31",
    "organizationId": "<optional tax filter>"
  },
  "format": "csv"
}
```

- `format`: `json` (default) or `csv`
- Org admins running `org.stamp_usage`: `organizationId` is forced to their membership; do not pass another org id.
- Tax users may filter by `organizationId` or omit for national scope.

Response:

```json
{
  "jobId": "uuid",
  "status": "QUEUED",
  "reportCode": "verification.summary",
  "pollUrl": "/api/v1/reports/jobs/uuid"
}
```

## Poll and download

| Step | Method | Path |
| --- | --- | --- |
| 1 | GET | `/reports/jobs/:id` — status, `downloadUrl` when `COMPLETED` |
| 2 | GET | `/reports/jobs/:id/download` — file body (local dev) or redirect (S3) |
| List | GET | `/reports/jobs` — paginated jobs for current user |

Job statuses: `QUEUED` → `RUNNING` → `COMPLETED` | `FAILED` | `EXPIRED` | `CANCELLED`

Poll every 2–5 seconds in the UI. Exports expire after 7 days (`expiresAt` on the job).

## Metric snapshots

Nightly cron (04:00 Africa/Addis_Ababa) writes `DashboardMetricSnapshot` rows:

| metricCode | Meaning |
| --- | --- |
| `verification.count` | Daily scan requests |
| `verification.invalid_rate` | Invalid scan percentage |
| `stamp.activated.count` | Stamps activated that day |
| `compliance.open_alerts` | Open alert count (end of day) |
| `compliance.open_cases` | Open case count (end of day) |
| `org.active.count` | Active organizations |

### Analytics APIs

| Method | Path | Actor |
| --- | --- | --- |
| GET | `/analytics/metrics?metricCode=&from=&to=` | tax / super_admin |
| GET | `/analytics/trends/:metricCode?from=&to=` | tax / super_admin |
| GET | `/dashboard/tax/analytics` | tax only — 30-day trend bundle for home charts |

Use snapshots for trend charts. Use live `GET /admin/verification-analytics` only for operational drill-down, not chart backfill.

## UI flow

1. Tax home (`GET /dashboard/tax`) — live queues for triage.
2. Trend widgets — `GET /dashboard/tax/analytics` or `/analytics/trends/verification.count`.
3. Export — run report → poll job → download CSV → link row clicks to `GET /search` where applicable.

## Failure modes

| HTTP | When |
| --- | --- |
| 403 | Wrong role, org scope denied, or job owned by another user |
| 404 | Unknown report code or job |
| 410 | Export expired |

Report worker failure does not affect other API traffic.

## Related

- [Dashboards](09-dashboards.md) — live home summaries
- [Unified search](12-search.md) — drill-down from report rows
- [Verification and compliance](06-verification-and-compliance.md) — live verification analytics
