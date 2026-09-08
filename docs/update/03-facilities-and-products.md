# Facilities and products

Prerequisite: organization `status` is `ACTIVE`. Creating a facility or product against a non-active org returns **409**.

These two catalogs should be usable before a license application (you will attach facility and product IDs to the license). Stamp orders later require **active** facilities, **active** products, and an **active** license.

## Facilities

```
APPLICATION --approve--> ACTIVE --suspend--> SUSPENDED
                           |                    |
                           +--close------------>+--close--> CLOSED
```

There is **no submit endpoint**. Create puts the site in `APPLICATION`; an approver moves it to `ACTIVE`.

### Who

| Action | Permission | Seeded roles |
| --- | --- | --- |
| Create | `facility:create` | `org_admin`, `super_admin` |
| List / get | `facility:read` | org admin, tax, super admin |
| Update, approve, suspend, close | `facility:update` | org admin, tax, super admin |

Tax does **not** have `facility:create`. Org admin technically can approve their own facility (`facility:update`). If the product rule is “tax must approve sites”, hide Approve for `org_admin` in the UI even though the API would allow it.

### Call order

1. Geography cascade (public) — same as organization forms.

2. `POST /facilities` — `facility:create`, org scope on body `organizationId`

```json
{
  "organizationId": "<org uuid>",
  "nameEn": "Addis Plant",
  "nameAm": "አዲስ ፋብሪካ",
  "type": "MANUFACTURING",
  "regionId": "<uuid>",
  "zoneId": "<uuid>",
  "woredaId": "<uuid>",
  "kebeleId": "<uuid>",
  "addressLine1": "Bole sub-city",
  "latitude": 9.01,
  "longitude": 38.76
}
```

`type`: `MANUFACTURING` | `WAREHOUSE` | `IMPORT_POINT` | `EXPORT_POINT` | `CUSTOMS` | `DISTRIBUTION` | `RETAIL` | `OFFICE` | `OTHER`

Result: `status = APPLICATION`, server `facilityCode` like `FAC-…`.

3. Optional `PUT /facilities/:id` — names, address, coordinates.

4. `POST /facilities/:id/approve` — no body → `ACTIVE`, `approvedAt` set. Only from `APPLICATION`.

5. Later: `POST /facilities/:id/suspend` (`ACTIVE` → `SUSPENDED`), `POST /facilities/:id/close` → `CLOSED`.

Lists: `GET /facilities/organization/:organizationId?status=APPLICATION&type=MANUFACTURING`

Detail: `GET /facilities/:id` (includes non-deleted production lines when present).

## Production lines

Prerequisite: parent facility `status` is `ACTIVE` and organization is `ACTIVE`. Register lines after the facility is approved.

```
INACTIVE --commission--> ACTIVE --suspend--> SUSPENDED
                            ^                    |
                            +----reactivate-------+
                            |
                            +--decommission--> ARCHIVED
```

There is no delete API. Decommissioned lines remain for audit (`ARCHIVED`).

### Who

| Action | Permission | Seeded roles |
| --- | --- | --- |
| Create | `production-line:create` | `org_admin`, `super_admin` |
| List / get | `production-line:read` | org admin, tax, super admin |
| Update, commission, suspend, reactivate, decommission | `production-line:update` | org admin, tax, super admin |

Seeded `tax_officer` has **read only** on production lines. Tax can suspend or decommission via `production-line:update` on the `tax_authority` role.

### Call order

1. Ensure the facility is `ACTIVE` (`POST /facilities/:id/approve` if needed).

2. `POST /facilities/:facilityId/production-lines` — `production-line:create`, facility scope

```json
{
  "lineCode": "LINE-01",
  "name": "Bottling line 1",
  "description": "330ml glass line"
}
```

`lineCode` must be unique within the facility (letters, numbers, `_`, `-`).

Result: `status = INACTIVE`.

3. Optional `PUT /production-lines/:id` — update `name`, `description` while not `ARCHIVED` or `DELETED`.

4. `POST /production-lines/:id/commission` — no body → `ACTIVE`, `commissionedAt` set. Only from `INACTIVE`.

5. Later: `POST /production-lines/:id/suspend` (`ACTIVE` → `SUSPENDED`), `POST /production-lines/:id/reactivate` (`SUSPENDED` → `ACTIVE`), `POST /production-lines/:id/decommission` → `ARCHIVED` (blocked if open production runs exist).

Lists: `GET /facilities/:facilityId/production-lines?status=ACTIVE`

Detail: `GET /production-lines/:id`

### Failure modes

| Code | When |
| --- | --- |
| 409 | Facility not active, duplicate `lineCode`, invalid lifecycle transition, open runs block decommission |
| 403 | Caller lacks facility scope |
| 400 | Edit attempted on `ARCHIVED` line |

### Suggested UI

- Facility detail tab “Production lines”: register → commission → show `ACTIVE` lines for future production-run flows.
- Disable Commission until facility is `ACTIVE`.
- Hide decommission when status is already `ARCHIVED`.

## Production runs

Prerequisite: production line `status` is `ACTIVE`, product `ACTIVE`, organization has an **active license** covering the facility and product (same rule as stamp orders).

```
PLANNED --start--> RUNNING --complete--> COMPLETED
   |                  |
   cancel             pause --> PAUSED --resume--> RUNNING
   v
CANCELLED
```

Stamp affix during a run is optional but recommended — pass `productionRunId` on `POST /stamps/affix` (see [Stamps and UID](05-stamps-and-uid.md)).

### Who

| Action | Permission | Seeded roles |
| --- | --- | --- |
| Create | `production-run:create` | `org_admin`, `super_admin` |
| List / get / reconciliation | `production-run:read` | org admin, tax, super admin |
| Update, start, pause, resume, complete, cancel | `production-run:update` | org admin, tax, super admin |

### Call order

1. Commission an `ACTIVE` production line (above).

2. `POST /production-lines/:productionLineId/production-runs` — `production-run:create`

```json
{
  "productId": "<product uuid>",
  "plannedQuantity": 10000
}
```

Result: `status = PLANNED`, server assigns `runNumber` like `RUN-…`.

3. Optional `PUT /production-runs/:id` — update `plannedQuantity` while `PLANNED`.

4. `POST /production-runs/:id/start` — no body → `RUNNING`, `startAt` set.

5. While `RUNNING` or `PAUSED`: affix stamps with `productionRunId` on `POST /stamps/affix`.

6. `POST /production-runs/:id/complete` — body `{ "actualQuantity": 9800 }` → `COMPLETED`, `endAt` set.

7. `GET /production-runs/:id/reconciliation` — returns `plannedQuantity`, `actualQuantity`, `markedQuantity` (affixed+ stamps), and `productionVariance`.

Optional: `POST /production-runs/:id/pause`, `POST /production-runs/:id/resume`, `POST /production-runs/:id/cancel` (only from `PLANNED`).

Lists: `GET /production-lines/:productionLineId/production-runs?status=RUNNING`

Org-wide: `GET /organizations/:organizationId/production-runs?facilityId=&productionLineId=&status=`

### Failure modes

| Code | When |
| --- | --- |
| 409 | Line not active, no license, invalid lifecycle transition, cancel blocked when stamps linked |
| 403 | Organization or facility scope denied |

### Suggested UI

- Line detail: create run → Start → show live reconciliation widget (marked vs actual).
- During affix operations UI, offer a picker of `RUNNING`/`PAUSED` runs for the same facility + product.

## Products

```
DRAFT --submit--> PENDING_APPROVAL --approve--> ACTIVE --suspend--> SUSPENDED
                         |                        |
                         reject                   discontinue
                         v                        v
                      REJECTED              DISCONTINUED
```

Rejected products have no “resubmit” API. Create a new product if needed.

### Who

| Action | Permission | Seeded roles |
| --- | --- | --- |
| Create, submit | `product:create` | `org_admin`, `super_admin` |
| Update, variants, packaging, **approve, reject, suspend, discontinue** | `product:update` | `org_admin`, `super_admin` |
| List / get | `product:read` | org admin, tax, super admin |

Seeded `tax_officer` has **read only** on products. They cannot call approve. Either use `super_admin` for catalog approval, or treat org-admin self-approval as the current rule and hide a separate tax queue.

### Lookups (public, before the form)

- `GET /reference/goods-categories` or `/reference/goods-categories/root`
- `GET /reference/units-of-measure` — use an id as `primaryUnitId` (seed includes `UNIT`, `LITER`, `KG`, `PACK`, `BOX`)

### Call order

1. `POST /products` — `product:create`, org scope on `organizationId`

```json
{
  "organizationId": "<org uuid>",
  "goodsCategoryId": "<uuid>",
  "nameEn": "Lager 330ml",
  "nameAm": "ላገር 330ሚሊ",
  "brandNameEn": "Example",
  "brandNameAm": "ምሳሌ",
  "descriptionEn": "Bottled lager",
  "descriptionAm": "…",
  "primaryUnitId": "<uom uuid>",
  "manufacturerReference": "SKU-330",
  "exciseRate": 0
}
```

Result: `status = DRAFT`. Server assigns `productCode`. If `exciseRate` is omitted, the API defaults it from the active [excise tariff](10-super-admin.md) for the selected goods category (effective-dated national schedule).

2. Optional while draft (or later with `product:update`):

   - `PUT /products/:id` — names, brand, description, excise rate
   - `POST /products/:id/variants` then `PUT /products/:id/variants/:variantId`
   - `POST /products/:id/packaging` then `PUT /products/:id/packaging/:packagingId`

Variant create:

```json
{
  "code": "330-GLASS",
  "nameEn": "330ml glass",
  "nameAm": "330ሚሊ ብርጭቆ",
  "volume": 330,
  "unitId": "<uom uuid>",
  "sku": "EX-330",
  "gtin": "1234567890123"
}
```

Packaging create (`level`: `UNIT` | `PRIMARY_PACKAGE` | `CASE` | `CARTON` | `PALLET` | `MASTER_CARTON` | `OTHER`):

```json
{
  "level": "CASE",
  "code": "CASE-24",
  "unitsPerParent": 24,
  "widthMm": 400,
  "heightMm": 300,
  "depthMm": 300,
  "netWeightG": 8000,
  "grossWeightG": 8500
}
```

3. `POST /products/:id/submit` — only from `DRAFT` → `PENDING_APPROVAL`.

4. `POST /products/:id/approve` — only from `PENDING_APPROVAL` → `ACTIVE`.

   Or `POST /products/:id/reject` with `{ "reason": "Wrong category" }` → `REJECTED`.

5. On an active product: `POST /products/:id/suspend` `{ "reason": "…" }` or `POST /products/:id/discontinue`.

Lists: `GET /products/organization/:organizationId?status=DRAFT&goodsCategoryId=&search=`

Detail: `GET /products/:id`

## Suggested UI

- Facility: create wizard → “Awaiting approval” list → Approve → Active sites for license/stamp pickers (filter `status=ACTIVE`).
- Production line: on active facility → register line → commission → list `ACTIVE` lines on facility detail.
- Product: draft editor with variants/packaging tabs → Submit → Approve → only `ACTIVE` products in stamp order lines.
- Do not send stamp or license pickers unfiltered; inactive rows will fail later with 400/409.
