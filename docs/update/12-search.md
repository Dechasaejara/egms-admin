# Unified search

Cross-domain search for tax authority, super admin, and organization administrators. Public verification (`GET /public/verify`) remains separate.

## Permission

| Permission | Seeded roles |
| --- | --- |
| `search:read` | `super_admin`, `tax_authority`, `org_admin` |

Field officers and citizens do **not** receive this permission.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/search` | Unified search across allowed categories |
| GET | `/search/stamps` | Stamp UID prefix / exact lookup |
| GET | `/search/organizations` | Organization registry lookup (TIN, name, code) |

## Unified search — `GET /search`

### Query parameters

| Param | Required | Notes |
| --- | --- | --- |
| `q` | yes | Min 2 characters after trim |
| `categories` | no | Comma-separated: `organization`, `facility`, `license`, `product`, `stamp`, `batch`, `stamp_order`, `compliance_case`, `compliance_alert`, `field_officer`, `user` |
| `organizationId` | no | Tax/admin only — filter to one org. Org admins are always scoped to their membership. |
| `regionId` | no | Tax/admin only |
| `zoneId` | no | Tax/admin only |
| `woredaId` | no | Tax/admin only |
| `page` | no | Default 1 |
| `limit` | no | Default 20, max 100 |

When `categories` is omitted, all categories allowed for the caller are searched (up to 10 hits per category), merged and ranked by match score.

When a single category is specified, pagination applies directly to that category.

### Response

Standard success envelope. `data` is a paginated list:

```json
{
  "data": [
    {
      "category": "organization",
      "resourceId": "uuid",
      "titleEn": "Acme Breweries PLC",
      "titleAm": "አክሜ ቢራ ፋብሪካ",
      "subtitle": "1234567890 · ACTIVE",
      "matchedField": "tin",
      "highlight": "1234567890",
      "organizationId": "uuid",
      "deepLink": "/organizations/uuid",
      "score": 100
    }
  ],
  "pageInfo": {
    "currentPage": 1,
    "pageSize": 20,
    "totalPages": 1,
    "totalItems": 3,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

Use `deepLink` as a **frontend route hint** — map to your router (not a full API URL).

### Category visibility by role

| Category | org_admin | tax_authority | super_admin |
| --- | --- | --- | --- |
| organization | own org only | all (jurisdiction filters apply when assigned) | all |
| facility | own org | all | all |
| license | own org | all | all |
| product | own org | all | all |
| stamp | own org | all | all |
| batch | own org | all | all |
| stamp_order | own org | all | all |
| compliance_case | own org | all | all |
| compliance_alert | own org | all | all |
| field_officer | — | yes | yes |
| user | — | — | yes |

Opening a result detail screen still requires the domain permission (e.g. `compliance:read` for case detail).

## Quick stamp search — `GET /search/stamps`

| Param | Required |
| --- | --- |
| `q` | yes (min 2) |
| `limit` | no (default 20, max 50) |
| `organizationId` | no (tax/admin) |

Accepts raw UID, `EGMS:` prefix, or verify URLs — normalized the same way as verification.

Returns a plain array in `data` (not paginated).

## Quick organization search — `GET /search/organizations`

| Param | Required |
| --- | --- |
| `q` | yes (min 2) |
| `limit` | no (default 20, max 50) |
| `regionId`, `zoneId`, `woredaId` | no (tax/admin) |

Returns a plain array in `data`.

## Failure modes

| Status | When |
| --- | --- |
| 400 | `q` shorter than 2 characters |
| 401 | Missing or invalid token |
| 403 | Missing `search:read`; org admin passes another org’s `organizationId`; org admin uses geography filters |
| 200 + empty list | Valid query, no matches in scope |

## Suggested UI

1. **Tax dashboard global search bar** — call `GET /search?q=` with debounce ≥ 300 ms; group results by `category` in the dropdown.
2. **Org portal search** — same endpoint; only org-scoped categories return data.
3. **Stamp investigate field** — use `GET /search/stamps?q=` on tax stamp screens.
4. **Registry lookup** — use `GET /search/organizations?q=` when registering or reviewing manufacturers.

Enable the search bar when `search:read` is present in `POST /auth/me` permissions.
