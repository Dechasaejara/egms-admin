import { titleCase } from "@/lib/format";
import { statusLabel, type Locale } from "@/lib/i18n";

/** Values accepted by GET /devices/monitor `type`. */
export const DEVICE_MONITOR_LIST_TYPES = [
  "PRINTER",
  "CAMERA",
  "SCANNER",
  "SENSOR",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

export type DeviceMonitorListType = (typeof DEVICE_MONITOR_LIST_TYPES)[number];

const DEVICE_MONITOR_LIST_TYPE_SET = new Set<string>(DEVICE_MONITOR_LIST_TYPES);

export function parseDeviceMonitorListType(
  value?: string | null,
): DeviceMonitorListType | undefined {
  const type = value?.trim().toUpperCase();
  if (!type) return undefined;
  return DEVICE_MONITOR_LIST_TYPE_SET.has(type)
    ? (type as DeviceMonitorListType)
    : undefined;
}

export function deviceMonitorTypeFacetOptions() {
  return DEVICE_MONITOR_LIST_TYPES.map((type) => ({
    value: type,
    label: titleCase(type),
    searchText: type,
  }));
}

/** Values accepted by GET /devices/monitor `presence`. */
export const DEVICE_MONITOR_LIST_PRESENCES = ["ONLINE", "OFFLINE"] as const;

export type DeviceMonitorListPresence =
  (typeof DEVICE_MONITOR_LIST_PRESENCES)[number];

const DEVICE_MONITOR_LIST_PRESENCE_SET = new Set<string>(
  DEVICE_MONITOR_LIST_PRESENCES,
);

export function parseDeviceMonitorListPresence(
  value?: string | null,
): DeviceMonitorListPresence | undefined {
  const presence = value?.trim().toUpperCase();
  if (!presence) return undefined;
  return DEVICE_MONITOR_LIST_PRESENCE_SET.has(presence)
    ? (presence as DeviceMonitorListPresence)
    : undefined;
}

export function deviceMonitorPresenceFacetOptions(locale: Locale) {
  return DEVICE_MONITOR_LIST_PRESENCES.map((presence) => ({
    value: presence,
    label: statusLabel(locale, presence),
    searchText: [presence, statusLabel(locale, presence)].join(" "),
  }));
}
