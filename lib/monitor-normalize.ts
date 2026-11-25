import type {
  DeviceMonitorListMeta,
  DeviceMonitorPrintStats,
  DeviceMonitorRow,
  DeviceMonitorTelemetry,
  FactoryDevice,
} from "@/lib/api/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function pickString(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function pickNumber(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

function pickBool(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "boolean") return value;
  }
  return undefined;
}

function unwrapMonitorPayload(raw: unknown): Record<string, unknown> {
  if (!isRecord(raw)) return {};
  if (
    raw.deviceCode ||
    raw.device_code ||
    raw.presence ||
    raw.print ||
    raw.lastSeenAt ||
    raw.last_seen_at
  ) {
    return raw;
  }
  const nested = isRecord(raw.monitor) ? raw.monitor : isRecord(raw.data) ? raw.data : null;
  if (nested) return { ...raw, ...nested };
  if (isRecord(raw.device)) return { ...raw.device, ...raw };
  return raw;
}

function mapOrganization(raw: unknown) {
  if (!isRecord(raw)) return undefined;
  const id = pickString(raw, "id", "organizationId", "organization_id");
  if (!id) return undefined;
  return {
    id,
    organizationCode: pickString(raw, "organizationCode", "organization_code", "code"),
    legalNameEn: pickString(raw, "legalNameEn", "legal_name_en", "nameEn", "name_en", "name"),
    legalNameAm: pickString(raw, "legalNameAm", "legal_name_am", "nameAm", "name_am"),
    tin: pickString(raw, "tin"),
  };
}

function mapFacility(raw: unknown) {
  if (!isRecord(raw)) return undefined;
  const id = pickString(raw, "id", "facilityId", "facility_id");
  if (!id) return undefined;
  return {
    id,
    nameEn: pickString(raw, "nameEn", "name_en", "name"),
    nameAm: pickString(raw, "nameAm", "name_am"),
  };
}

function mapTelemetry(raw: unknown): DeviceMonitorTelemetry | undefined {
  if (!isRecord(raw)) return undefined;
  return {
    reportedState: pickString(raw, "reportedState", "reported_state") ?? null,
    errorCode: pickString(raw, "errorCode", "error_code") ?? null,
    errorMessage: pickString(raw, "errorMessage", "error_message") ?? null,
    reportedAt: pickString(raw, "reportedAt", "reported_at") ?? null,
    consumablePercent: pickNumber(raw, "consumablePercent", "consumable_percent") ?? null,
    deviceQueueDepth: pickNumber(raw, "deviceQueueDepth", "device_queue_depth") ?? null,
  };
}

function mapPrint(raw: unknown): DeviceMonitorPrintStats | undefined {
  if (!isRecord(raw)) return undefined;
  return raw as DeviceMonitorPrintStats;
}

function mapProductionLine(raw: unknown, index: number) {
  if (!isRecord(raw)) {
    return { id: `missing-line-${index}` };
  }
  return {
    id: pickString(raw, "id", "productionLineId", "production_line_id") ?? `missing-line-${index}`,
    nameEn: pickString(raw, "nameEn", "name_en", "name", "lineCode", "line_code"),
    nameAm: pickString(raw, "nameAm", "name_am"),
    lineQueue: pickNumber(raw, "lineQueue", "line_queue"),
    physicalProfileStatus: pickString(raw, "physicalProfileStatus", "physical_profile_status"),
    physicalProfileId: pickString(raw, "physicalProfileId", "physical_profile_id"),
    profileId: pickString(raw, "profileId", "profile_id"),
  };
}

/** Map gateway monitor JSON (nested or snake_case) → UI row. */
export function coerceMonitorRow(
  raw: unknown,
  routeDeviceId: string,
): DeviceMonitorRow & DeviceMonitorListMeta {
  const root = unwrapMonitorPayload(raw);
  const id = pickString(root, "id", "deviceId", "device_id") ?? routeDeviceId;

  const linesRaw = root.productionLines ?? root.production_lines;
  const productionLines = Array.isArray(linesRaw)
    ? linesRaw.map((line, index) => mapProductionLine(line, index))
    : undefined;

  const printRaw = root.print;
  const telemetryRaw = root.telemetry;

  const row: DeviceMonitorRow & DeviceMonitorListMeta = {
    id,
    deviceCode: pickString(root, "deviceCode", "device_code", "code"),
    type: pickString(root, "type", "deviceType", "device_type"),
    printerClass: pickString(root, "printerClass", "printer_class") as DeviceMonitorRow["printerClass"],
    printConfirmationRequired: pickBool(root, "printConfirmationRequired", "print_confirmation_required"),
    status: pickString(root, "status"),
    presence: pickString(root, "presence"),
    lastSeenAt: pickString(root, "lastSeenAt", "last_seen_at") ?? null,
    organization: (() => {
      const nested = mapOrganization(root.organization);
      if (nested) return nested;
      const orgId = pickString(root, "organizationId", "organization_id");
      return orgId ? { id: orgId } : undefined;
    })(),
    facility: (() => {
      const nested = mapFacility(root.facility);
      if (nested) return nested;
      const facilityId = pickString(root, "facilityId", "facility_id");
      return facilityId ? { id: facilityId } : undefined;
    })(),
    productionLines,
    telemetry: mapTelemetry(telemetryRaw),
    print: mapPrint(printRaw),
    offlineAfterSeconds: pickNumber(root, "offlineAfterSeconds", "offline_after_seconds"),
    printedTodayTimeZone: pickString(root, "printedTodayTimeZone", "printed_today_time_zone"),
  };

  if (row.facility && !row.facility.nameEn) {
    row.facility = {
      ...row.facility,
      nameEn:
        row.facility.nameEn ??
        pickString(root, "facilityNameEn", "facility_name_en", "facilityName", "facility_name"),
      nameAm: row.facility.nameAm ?? pickString(root, "facilityNameAm", "facility_name_am"),
    };
  }

  if (row.printerClass && !row.type) row.type = "PRINTER";
  return row;
}

export function mergeMonitorRows(
  base: DeviceMonitorRow,
  patch?: DeviceMonitorRow | null,
): DeviceMonitorRow {
  if (!patch) return base;
  return {
    ...base,
    ...patch,
    id: base.id || patch.id,
    deviceCode: base.deviceCode ?? patch.deviceCode,
    type: base.type ?? patch.type,
    printerClass: base.printerClass ?? patch.printerClass,
    status: base.status ?? patch.status,
    presence: base.presence ?? patch.presence,
    lastSeenAt: base.lastSeenAt ?? patch.lastSeenAt,
    organization: base.organization ?? patch.organization,
    facility: base.facility ?? patch.facility,
    telemetry: base.telemetry ?? patch.telemetry,
    print: base.print ?? patch.print,
    productionLines:
      (base.productionLines?.length ?? 0) > 0 ? base.productionLines : patch.productionLines,
    printConfirmationRequired:
      base.printConfirmationRequired ?? patch.printConfirmationRequired,
  };
}

export function applyFactoryDeviceRegistry(row: DeviceMonitorRow, device: FactoryDevice): DeviceMonitorRow {
  const printerClass = device.printerClass ?? row.printerClass;
  return {
    ...row,
    deviceCode: row.deviceCode ?? device.deviceCode,
    printerClass,
    type: row.type ?? (printerClass ? "PRINTER" : row.type),
    status: row.status ?? device.status,
  };
}
