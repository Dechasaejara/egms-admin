# EGMS mobile API contract (for backend)

Base URL: `/api/v1`  
Envelope: `{ "success": true, "data": ..., "correlationId": "...", "timestamp": "..." }`  
Errors: `{ "success": false, "error": { "code": "...", "message": "..." }, "correlationId": "...", "timestamp": "..." }`

Geography already exists (`GET /reference/geography/...`). Use those **UUIDs**. Do not accept free-text city as the official place.

Auth: public routes = none (rate-limit). Officer routes = `Authorization: Bearer <accessToken>`.

---

## 1. Public verify (Verify app + Officer scan)

`POST /public/verify`

Citizen and officer both use this. Officer adds `inspectionTaskId` when a task is in progress.

**Request**

```json
{
  "code": "stamp-uid-or-qr-payload",
  "deviceId": "store-compliant-uuid",
  "channel": "PUBLIC",
  "regionId": "uuid",
  "zoneId": "uuid",
  "woredaId": "uuid",
  "kebeleId": "uuid",
  "locationId": "uuid",
  "latitude": 9.03,
  "longitude": 38.74,
  "inspectionTaskId": "uuid"
}
```

| Field | Required | Notes |
|---|---|---|
| `code` | yes | Scanned stamp UID |
| `deviceId` | yes | Device UUID from the app |
| `channel` | yes | `PUBLIC` or `OFFICER` |
| `kebeleId` / `locationId` | yes for PUBLIC | Same UUID; `locationId` = kebele |
| `regionId`, `zoneId`, `woredaId` | yes for PUBLIC | Parents of kebele |
| `latitude`, `longitude` | no | GPS at scan time; not a substitute for kebele |
| `inspectionTaskId` | OFFICER when on a task | Must belong to the caller |

**Response `data`**

```json
{
  "result": "GENUINE",
  "confidence": "authoritative",
  "message": "Stamp verified as genuine",
  "serialNumber": "UID...",
  "stampKebeleId": "uuid-or-null",
  "locationMatch": true,
  "product": {
    "name": "St. George Beer 330ml",
    "brand": "St. George",
    "sku": "SKU-001",
    "category": "Alcoholic Beverage",
    "unitVolume": 330,
    "unitVolumeUom": "ml"
  },
  "manufacturer": { "name": "Brewery Share Company", "tin": "0001234567" },
  "activatedAt": "2026-01-01T00:00:00.000Z",
  "expiresAt": "2027-01-01T00:00:00.000Z",
  "scanCount": 1
}
```

`result`: `GENUINE` | `FAKE` | `SUSPICIOUS` | `EXPIRED` | `NOT_FOUND` | `PROVISIONAL` | `UNCONFIRMED`  
`confidence`: `authoritative` | `provisional` | `unconfirmed`  
Never return `GENUINE` + `authoritative` for blackout/provisional stamps.  
`locationMatch`: `false` if stamp’s registered kebele ≠ request `kebeleId` (officer conflict).

---

## 2. Public report (Verify app)

`POST /public/reports`

**Request**

```json
{
  "stampUid": "UID...",
  "deviceId": "store-compliant-uuid",
  "regionId": "uuid",
  "zoneId": "uuid",
  "woredaId": "uuid",
  "kebeleId": "uuid",
  "locationId": "uuid",
  "purchaseLocation": "Merkato, stall 12",
  "phone": "+2519...",
  "photo": "https-or-omit",
  "productName": "optional display name",
  "latitude": 9.03,
  "longitude": 38.74
}
```

**Response `data`**

```json
{ "caseId": "uuid", "caseNumber": "EGMS-123456", "status": "OPEN" }
```

Create a compliance case. Kebele on the case = `kebeleId`.

---

## 3. Officer inspections

`GET /officer/inspections` — list assigned to the caller (jurisdiction-filtered).

`GET /officer/inspections/{id}`

`POST /officer/inspections/{id}/start` — `assigned` → `in_progress`. Body empty.

`POST /officer/inspections/{id}/complete`

**Complete request**

```json
{
  "notes": "Stamps matched stock.",
  "photos": ["https-or-local-uri-1", "https-or-local-uri-2"],
  "excisePaid": true
}
```

`notes` and 1–3 `photos` are required by the Officer app before complete.

`POST /officer/inspections/{id}/flags` — officer flags a fake/mismatch stamp for a compliance case. **Do not** reuse `POST /public/reports`.

```json
{
  "scanId": "uuid",
  "uid": "UID...",
  "reason": "fake",
  "notes": "optional"
}
```

`reason`: `fake` | `mismatch` | `suspicious`  
Response `data`: `{ "caseNumber": "EGMS-123456", "scanId": "uuid" }`

**Inspection object (`data` or list item)**

```json
{
  "id": "uuid",
  "status": "assigned",
  "assignedAt": "2026-08-25T08:00:00.000Z",
  "dueAt": "2026-08-27T08:00:00.000Z",
  "completedAt": null,
  "organization": {
    "id": "uuid",
    "legalName": "Brewery Share Company",
    "tin": "0001234567",
    "category": "Alcoholic Beverage"
  },
  "facility": {
    "id": "uuid",
    "name": "Bole Road Retail Depot",
    "address": "Bole Road",
    "regionId": "uuid",
    "zoneId": "uuid",
    "woredaId": "uuid",
    "kebeleId": "uuid",
    "latitude": 8.9941,
    "longitude": 38.7876
  },
  "excise": {
    "status": "due",
    "amountEtb": 186400,
    "period": "2026-Q2",
    "lastFiledAt": "2026-04-12T09:00:00.000Z",
    "notes": "Inspect stock against stamp records."
  },
  "category": "Alcoholic Beverage",
  "minScansRequired": 5,
  "scansCompleted": 0,
  "priority": "high",
  "scanLog": [
    {
      "id": "uuid",
      "uid": "UID...",
      "result": "GENUINE",
      "scannedAt": "2026-08-25T10:00:00.000Z",
      "locationMatch": true,
      "productName": "St. George Beer 330ml",
      "flagged": false,
      "caseNumber": null
    }
  ]
}
```

`status`: `assigned` | `in_progress` | `completed`  
`priority`: `normal` | `high`  
`category`: goods category for officer task tabs (same as `organization.category` when omitted).  
`minScansRequired` / `scansCompleted`: officer must complete at least `minScansRequired` stamp scans on this inspection before `POST .../complete` succeeds. Increment `scansCompleted` on each officer verify with this `inspectionTaskId` (do not count `NOT_FOUND`). Append the same verify to `scanLog` (including `NOT_FOUND`).

---

## 4. Officer profile (extend existing `POST /auth/me`)

Include jurisdiction so the app can default/lock geography:

```json
{
  "id": "uuid",
  "name": "Hanna Bekele",
  "email": "officer@egms.gov.et",
  "badgeNumber": "EGMS-INS-1001",
  "jurisdiction": {
    "regionId": "uuid",
    "zoneId": "uuid",
    "woredaId": "uuid"
  }
}
```

---

## 5. Officer notifications (not in live OpenAPI yet)

`GET /officer/notifications` — inbox for the signed-in officer.

`POST /officer/notifications/{id}/read`

`POST /officer/notifications/read-all`

`POST /officer/devices/push-token`

```json
{ "token": "ExponentPushToken[…]", "platform": "android", "deviceId": "store-compliant-uuid" }
```

`DELETE /officer/devices/push-token`

Notification object:

```json
{
  "id": "uuid",
  "kind": "assignment",
  "title": "New inspection assigned",
  "body": "Bole Road Retail Depot",
  "createdAt": "2026-08-25T08:00:00.000Z",
  "readAt": null,
  "inspectionTaskId": "uuid"
}
```

`kind`: `assignment` | `overdue` | `flagged` | `system`

---

## Already live (do not replace)

- `GET /reference/geography/regions` (+ zones/woredas/kebeles cascade)
- `POST /auth/login` `{ identifier, password, deviceId, deviceName }`
- `POST /auth/refresh` `{ refreshToken }`
- `POST /auth/logout`
- `POST /auth/me`

Stamp `GET /stamps/uid/{uid}` stays for internal/authenticated use. **Public Verify must not require a citizen login.**
