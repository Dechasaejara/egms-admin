import type { AuthUser, DeviceMonitorRow } from "@/lib/api/types";
import {
  canManageFactoryDevice,
  canOperateProductionLine,
} from "@/lib/auth/permissions";
import { hasMonitorPrintBlock } from "@/features/devices/monitor-print";

const PRINTER_TYPES = new Set(["PRINTER", "LINE", "HANDHELD"]);

export function shortEntityId(value?: string | null, fallback = "—") {
  if (typeof value !== "string" || !value.trim()) return fallback;
  return value.length > 8 ? value.slice(0, 8) : value;
}

/** Monitor GET may omit `id`; route param is the canonical device id. */
export function normalizeMonitorDetail<T extends { id?: string; productionLines?: Array<{ id?: string }> }>(
  raw: T,
  routeDeviceId: string,
): T & { id: string } {
  const extended = raw as T & { deviceId?: string };
  const id = raw.id ?? extended.deviceId ?? routeDeviceId;
  const productionLines = (raw.productionLines ?? []).map((line, index) => ({
    ...line,
    id: line.id ?? `missing-line-${index}`,
  }));
  return { ...raw, id, productionLines };
}

/** Detail header badge — presence first, else stored lifecycle/status. */
export function monitorDeviceHeaderStatus(row: DeviceMonitorRow): string | undefined {
  const presence = row.presence?.trim();
  if (presence) return presence;
  const status = row.status?.trim();
  return status || undefined;
}

export function monitorDeviceLabel(row: { deviceCode?: string; id?: string }, routeDeviceId?: string) {
  if (row.deviceCode?.trim()) return row.deviceCode.trim();
  const id = row.id ?? routeDeviceId;
  return shortEntityId(id);
}

export function isMonitorPrinter(row: DeviceMonitorRow): boolean {
  if (hasMonitorPrintBlock(row.print)) return true;
  if (row.type === "PRINTER") return true;
  if (row.printerClass && PRINTER_TYPES.has(row.printerClass)) return true;
  const type = String(row.type ?? "").toUpperCase();
  if (type.includes("PRINTER")) return true;
  return false;
}

const STORED_LIFECYCLE = new Set([
  "SUSPENDED",
  "REVOKED",
  "DECOMMISSIONED",
  "PROVISIONING",
]);

/** Doc 24 — stored status stays distinct from derived presence (OFFLINE). */
export function isStoredLifecycleStatus(status?: string | null): boolean {
  if (!status) return false;
  return STORED_LIFECYCLE.has(status.toUpperCase());
}

/** doc 24 — suspend/revoke/rotate on monitor: `factory-device:manage` */
export function canManageFactoryMonitorLifecycle(user: AuthUser): boolean {
  return canManageFactoryDevice(user);
}

export function presenceAllowsPrinterRun(presence?: string | null): boolean {
  const value = String(presence ?? "").toUpperCase();
  return value === "ONLINE" || value === "DEGRADED";
}

/** doc 17 — start/stop when online/degraded and caller may operate the line printer is on */
export function canShowPrinterRunControls(user: AuthUser, row: DeviceMonitorRow): boolean {
  if (!presenceAllowsPrinterRun(row.presence)) return false;
  if (!canOperateProductionLine(user)) return false;
  return (row.productionLines?.length ?? 0) > 0;
}
