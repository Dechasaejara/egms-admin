import {
  DEVICE_LIST_LIMIT_DEFAULT,
  DEVICE_MONITOR_LIST_PRESENCES,
  DEVICE_MONITOR_LIST_TYPES,
  type DeviceMonitorListPresenceValue,
  type DeviceMonitorListTypeValue,
} from "@/features/devices/schemas";
import { titleCase } from "@/lib/format";
import { statusLabel, type Locale } from "@/lib/i18n";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type DevicesListUrlQuery = {
  organizationId?: string;
  facilityId?: string;
  type?: DeviceMonitorListTypeValue;
  presence?: DeviceMonitorListPresenceValue;
  page: number;
  pageSize: number;
  tab?: string;
};

const TYPE_SET = new Set<string>(DEVICE_MONITOR_LIST_TYPES);
const PRESENCE_SET = new Set<string>(DEVICE_MONITOR_LIST_PRESENCES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseDeviceMonitorListType(
  value?: string | null,
): DeviceMonitorListTypeValue | undefined {
  const type = value?.trim().toUpperCase();
  if (!type) return undefined;
  return TYPE_SET.has(type) ? (type as DeviceMonitorListTypeValue) : undefined;
}

export function parseDeviceMonitorListPresence(
  value?: string | null,
): DeviceMonitorListPresenceValue | undefined {
  const presence = value?.trim().toUpperCase();
  if (!presence) return undefined;
  return PRESENCE_SET.has(presence)
    ? (presence as DeviceMonitorListPresenceValue)
    : undefined;
}

export function deviceMonitorTypeFacetOptions() {
  return DEVICE_MONITOR_LIST_TYPES.map((type) => ({
    value: type,
    label: titleCase(type),
    searchText: type,
  }));
}

export function deviceMonitorPresenceFacetOptions(locale: Locale) {
  return DEVICE_MONITOR_LIST_PRESENCES.map((presence) => ({
    value: presence,
    label: statusLabel(locale, presence),
  }));
}

export function parseDevicesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): DevicesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    facilityId: one(searchParams.facilityId)?.trim() || undefined,
    type: parseDeviceMonitorListType(one(searchParams.type)),
    presence: parseDeviceMonitorListPresence(one(searchParams.presence)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE || DEVICE_LIST_LIMIT_DEFAULT,
    tab: one(searchParams.tab)?.trim() || undefined,
  };
}
