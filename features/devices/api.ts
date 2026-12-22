import "server-only";
import { ApiError, apiPage, apiRequest } from "@/lib/api/client";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { coerceMonitorRow, mergeMonitorRows } from "@/features/devices/monitor-normalize";
import { listAllFacilities } from "@/lib/platform-lists";
import { deviceMonitorRowSchema, listDeviceMonitorQuerySchema, type ListDeviceMonitorQuery } from "@/features/devices/schemas";
import type {
  DeviceMonitorListMeta,
  DeviceMonitorRow,
  Facility,
  Paginated,
} from "@/lib/api/types";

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

export function listDeviceMonitorPage(
  token: string,
  filters: DeviceMonitorFilters = {},
) {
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

/** Detail row hydrated from the monitor list when the detail payload is sparse. */
export async function loadDeviceMonitorDetail(token: string, id: string) {
  const raw = await getDeviceMonitor(token, id);
  let row = coerceMonitorRow(raw, id);

  try {
    const page = await listDeviceMonitorPage(token, {
      limit: 100,
      page: 1,
      sortBy: "lastSeenAt",
      sortOrder: "desc",
    });
    const listRow = page.data
      .map((item) => coerceMonitorRow(item, pickListRowId(item, id)))
      .find((item) => matchMonitorId(item, id));
    if (listRow) row = mergeMonitorRows(row, listRow);
  } catch (error) {
    if (
      !(
        error instanceof ApiError &&
        (error.status === 404 || error.status === 405)
      )
    ) {
      throw error;
    }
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
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 405)
    ) {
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

export type DeviceMonitorFeatureList = Paginated<DeviceMonitorRow> & {
  routeMissing?: boolean;
};

function logDeviceParseFailure(scope: string, error: unknown) {
  console.error(`Device monitor ${scope} failed schema parse`, error);
}

function keepDeviceMonitorRow(
  scope: string,
  row: DeviceMonitorRow,
): DeviceMonitorRow {
  const parsed = deviceMonitorRowSchema.safeParse(row);
  if (!parsed.success) {
    logDeviceParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function toMonitorFilters(query: ListDeviceMonitorQuery): DeviceMonitorFilters {
  return {
    page: query.page,
    limit: query.limit,
    sortBy: "lastSeenAt",
    sortOrder: "desc",
    organizationId: query.organizationId,
    facilityId: query.facilityId,
    type: query.type,
    presence: query.presence,
  };
}

function coerceListRows(rows: DeviceMonitorRow[]): DeviceMonitorRow[] {
  return rows.map((item, index) =>
    keepDeviceMonitorRow(
      "list row",
      coerceMonitorRow(
        item,
        item.id ??
          (item as DeviceMonitorRow & { deviceId?: string }).deviceId ??
          `row-${index}`,
      ),
    ),
  );
}

/**
 * Gateway list: GET `/devices/monitor` with `page` + `limit`.
 * `pageSize` is the UI alias; the wire query uses `limit`.
 */
export async function listDeviceMonitorForFeature(
  token: string,
  filters: ListDeviceMonitorQuery | Record<string, unknown> = {},
): Promise<DeviceMonitorFeatureList> {
  const query = listDeviceMonitorQuerySchema.parse(filters);
  try {
    const page = await listDeviceMonitorPage(token, toMonitorFilters(query));
    return {
      data: coerceListRows(page.data),
      pageInfo: page.pageInfo,
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 405)
    ) {
      return {
        data: [],
        pageInfo: emptyPageInfo(),
        routeMissing: true,
      };
    }
    throw error;
  }
}

export async function getDeviceMonitorForFeature(
  token: string,
  id: string,
): Promise<DeviceMonitorRow> {
  const row = await loadDeviceMonitorDetail(token, id);
  return keepDeviceMonitorRow("detail", row);
}

export function listDeviceMonitorFacilitiesForFeature(
  token: string,
  organizationId?: string,
): Promise<Facility[]> {
  return listAllFacilities(token, { organizationId });
}

export { listOrganizationsForScopePicker };
