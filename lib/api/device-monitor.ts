import "server-only";
import { ApiError, apiPage, apiRequest } from "@/lib/api/client";
import type { DeviceMonitorListMeta, DeviceMonitorRow } from "@/lib/api/types";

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
  return apiRequest<DeviceMonitorRow & DeviceMonitorListMeta>(`/devices/${id}/monitor`, {
    token,
  });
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
