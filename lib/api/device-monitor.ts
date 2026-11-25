import "server-only";
import { ApiError, apiPage, apiRequest } from "@/lib/api/client";
import { getFactoryDevice } from "@/lib/api/factory-print";
import type { DeviceMonitorListMeta, DeviceMonitorRow } from "@/lib/api/types";
import {
  applyFactoryDeviceRegistry,
  coerceMonitorRow,
  mergeMonitorRows,
} from "@/lib/monitor-normalize";

export type DeviceMonitorFilters = {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  organizationId?: string;
  facilityId?: string;
  type?: string;
  presence?: "ONLINE" | "OFFLINE";
};

export function listDeviceMonitorPage(token: string, filters: DeviceMonitorFilters = {}) {
  return apiPage<DeviceMonitorRow>("/devices/monitor", {
    token,
    query: {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      sortBy: filters.sortBy ?? "lastSeenAt",
      sortOrder: filters.sortOrder ?? "desc",
      organizationId: filters.organizationId,
      facilityId: filters.facilityId,
      type: filters.type,
      presence: filters.presence,
    },
  });
}

export function getDeviceMonitor(token: string, id: string) {
  return apiRequest<unknown>(`/devices/${id}/monitor`, {
    token,
  });
}

function matchMonitorId(row: DeviceMonitorRow, id: string) {
  return row.id === id || row.deviceCode === id;
}

/** Detail row with list + registry hydration when the monitor payload is sparse. */
export async function loadDeviceMonitorDetail(token: string, id: string) {
  const raw = await getDeviceMonitor(token, id);
  let row = coerceMonitorRow(raw, id);

  try {
    const page = await listDeviceMonitorPage(token, { limit: 100, page: 1, sortBy: "lastSeenAt", sortOrder: "desc" });
    const listRow = page.data
      .map((item) => coerceMonitorRow(item, pickListRowId(item, id)))
      .find((item) => matchMonitorId(item, id));
    if (listRow) row = mergeMonitorRows(row, listRow);
  } catch (error) {
    if (!(error instanceof ApiError && (error.status === 404 || error.status === 405))) throw error;
  }

  try {
    const registered = await getFactoryDevice(token, id);
    row = applyFactoryDeviceRegistry(row, registered);
  } catch (error) {
    if (!(error instanceof ApiError && (error.status === 404 || error.status === 405))) throw error;
  }

  return row;
}

function pickListRowId(item: DeviceMonitorRow, fallback: string) {
  const extended = item as DeviceMonitorRow & { deviceId?: string };
  return item.id ?? extended.deviceId ?? fallback;
}

export type DeviceMonitorListResult = {
  items: DeviceMonitorRow[];
  pageInfo: Awaited<ReturnType<typeof listDeviceMonitorPage>>["pageInfo"];
  meta?: DeviceMonitorListMeta;
  listUnavailable?: boolean;
};

/** Prefer update-11 monitor list; fall back when the gateway route is not mounted yet. */
export async function queryDeviceMonitorList(
  token: string,
  filters: DeviceMonitorFilters = {},
): Promise<DeviceMonitorListResult> {
  try {
    const page = await listDeviceMonitorPage(token, filters);
    return { items: page.data, pageInfo: page.pageInfo };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
      return { items: [], pageInfo: emptyPageInfo(), listUnavailable: true };
    }
    throw error;
  }
}

function emptyPageInfo() {
  return {
    currentPage: 1,
    pageSize: 0,
    totalPages: 0,
    totalItems: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  };
}
