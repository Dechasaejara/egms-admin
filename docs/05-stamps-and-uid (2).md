# Stamp orders, UID policies, and stamp lifecycle

Do this last. Hard prerequisites the API checks:

- Organization `ACTIVE`
- Facility `ACTIVE` and owned by that org
- Each product `ACTIVE` and owned by that org
- Active unexpired **license** covering that facility and those products (or a license with empty facility/product lists)
- An **ACTIVE** UID serialization policy that matches the batch (org/product/marking type), or you pass a specific rule id at generation time

Payment states (`PAYMENT_PENDING`, `PAYMENT_VERIFIED`) exist on orders but **there is no payment API**. Review currently accepts `SUBMITTED` or `PAYMENT_VERIFIED`.

## A. UID policy (platform / tax admin)

Stamps get unique IDs from an active policy. Without this, `POST /admin/uid-batches/generate` fails with “No active UID policy matches this batch”.

```
DRAFT --validate--> (same) --submit--> PENDING_APPROVAL --approve--> (still PENDING_APPROVAL, approvedAt set)
                                              |
                                              activate --> ACTIVE
                                              retire   --> RETIRED
```

Activate retires any other **ACTIVE** rule with the same `code`.

| Action | Method | Permission | Seeded roles |
| --- | --- | --- | --- |
| Create, validate, submit | `/admin/uid-policies…` | `uid:create` | `super_admin` |
| Approve, activate, retire | | `uid:approve` | tax, super admin |
| List, get, preview | | `uid:read` | tax, super admin |
| Generate UIDs | `POST /admin/uid-batches/generate` | `uid:create` | `super_admin` |

### Call order

1. `POST /admin/uid-policies`

```json
{
  "code": "DOMESTIC-DEFAULT",
  "nameEn": "Domestic default",
  "nameAm": "የሀገር ውስጥ",
  "priority": 100,
  "template": "{ORG}{PRODUCT}{SEQ}",
  "components": [
    { "position": 0, "type": "ORGANIZATION_CODE" },
    { "position": 1, "type": "PRODUCT_CODE" },
    { "position": 2, "type": "SEQUENCE", "sequenceKey": "default", "width": 8, "paddingCharacter": "0" }
  ]
}
```

Optional: `organizationId`, `productId`, `markingTypeId` to narrow matching. Component `type`: `FIXED_TEXT` | `ORGANIZATION_CODE` | `PRODUCT_CODE` | `MARKING_TYPE_CODE` | `FACILITY_CODE` | `DATE` | `SEQUENCE` | `CHECK_DIGIT`.

2. `POST /admin/uid-policies/:id/validate` → `{ valid, errors }`
3. Optional `POST /admin/uid-policies/:id/preview` with org/product/facility/marking **codes** (not UUIDs) and optional `count`
4. `POST /admin/uid-policies/:id/submit` — fails if validation errors
5. `POST /admin/uid-policies/:id/approve` then `POST /admin/uid-policies/:id/activate`

List: `GET /admin/uid-policies?status=ACTIVE`

## B. Stamp order (org → tax)

```
DRAFT --submit--> SUBMITTED --review--> UNDER_REVIEW --approve--> APPROVED
  |                  |                      |
  cancel             cancel                 reject --> REJECTED
  v                  v
CANCELLED         CANCELLED
```

Approve is also allowed directly from `SUBMITTED` (skip review). Approve creates one `StampBatch` per order line (`status = REQUESTED`).

### Who

| Action | Permission | Seeded roles |
| --- | --- | --- |
| Create, submit, cancel | `stamp:order` | `org_admin`, `super_admin` |
| List / get order, batch, stamps | `stamp:read` | org admin, tax, super admin |
| Review, approve, reject order; approve returns | `stamp:approve` | tax, super admin |
| Allocate / deliver / affix / activate / in-market / destroy / revoke; request return | `stamp:manage` | **`super_admin` only** in seed |

Org portal: order + track. Tax: approve order. Super admin (or a future role with `stamp:manage`): physical lifecycle. Tax cannot move stamps through allocate/deliver today.

### Call order

1. Lookups: active facilities, active products, `GET /reference/marking-types` (seed: `DOMESTIC`, `EXPORT`, `DUTY_FREE`, `SPECIAL`).

2. `POST /stamp-orders`

```json
{
  "organizationId": "<org uuid>",
  "facilityId": "<facility uuid>",
  "requestedDeliveryDate": "2026-09-01",
  "notes": "Q3 production",
  "items": [
    {
      "productId": "<product uuid>",
      "markingTypeId": "<marking type uuid>",
      "requestedQty": 1000
    }
  ]
}
```

At least one item. **409/400** if org/facility/product inactive, marking type invalid, or license coverage missing.

3. `POST /stamp-orders/:id/submit` — `DRAFT` → `SUBMITTED`

   `POST /stamp-orders/:id/cancel` — `DRAFT` or `SUBMITTED` only.

4. Tax: `GET /organizations/:organizationId/stamp-orders?status=SUBMITTED`

5. Optional `POST /stamp-orders/:id/review` → `UNDER_REVIEW`

6. `POST /stamp-orders/:id/approve` → `APPROVED` + batches

   Or `POST /stamp-orders/:id/reject` `{ "reason": "…" }` → `REJECTED`

7. `GET /stamp-orders/:id` (items include `batches`) or `GET /stamp-batches/:id`

## C. Generate stamp UIDs (admin)

After approve, each batch is `REQUESTED` with `quantity` set and `issuedQuantity` 0.

`POST /admin/uid-batches/generate`

```json
{
  "stampBatchId": "<batch uuid>",
  "quantity": 1000,
  "serializationRuleId": "<optional policy uuid>"
}
```

If `serializationRuleId` is omitted, the server picks an **ACTIVE** matching policy. `quantity` optional (defaults to remaining). Max 5000 per call.

Creates `ExciseStamp` rows at `ISSUED`. When the batch is fully issued, batch `status` becomes `ISSUED`.

`GET /admin/uid-batches/:id` — generation job record.

`GET /organizations/:organizationId/stamps?status=ISSUED` — stamps to show in a grid.

`GET /stamps/:id` or `GET /stamps/uid/:uid`

## D. Stamp lifecycle (admin / operations)

Happy path after UIDs exist:

```
ISSUED → ALLOCATED → DELIVERED → AFFIXED → ACTIVATED → IN_MARKET
```

Each step is a POST with:

```json
{
  "stampIds": ["<uuid>", "<uuid>"],
  "reason": "optional"
}
```

| Step | Endpoint |
| --- | --- |
| Allocate | `POST /stamps/allocate` |
| Deliver | `POST /stamps/deliver` |
| Affix | `POST /stamps/affix` |
| Activate | `POST /stamps/activate` |
| In market | `POST /stamps/in-market` |
| Destroy | `POST /stamps/destroy` |
| Revoke | `POST /stamps/revoke` |

Wrong jump (e.g. ISSUED → AFFIXED) → **409**.

**Return**

1. `POST /stamp-returns` `{ "stampId", "organizationId", "facilityId?", "reason" }`  
   Stamp → `RETURN_REQUESTED`. Allowed from ISSUED, ALLOCATED, or DELIVERED.
2. `POST /stamp-returns/:id/approve` (`stamp:approve`) → stamp `RETURNED`.

From `IN_MARKET` the only implemented forward move is `revoke`.

## Suggested UI

1. Admin: UID policy wizard (create → validate → submit → tax approve → activate) before any issuance.
2. Org: stamp order wizard (facility + lines of product × marking type × qty) → submit → wait.
3. Tax: order inbox → approve (creates batches).
4. Admin: generate UIDs per batch → export/print list.
5. Operations: multi-select stamps and run the next legal transition; disable illegal buttons from current `status`.
6. Returns: org/admin request; tax approve.

## End-to-end dependency (one sentence)

Active org → active facility + active product → issued license → active UID policy → stamp order approved → UID generate (`ISSUED` stamps) → allocate → deliver → affix → activate → in-market.
