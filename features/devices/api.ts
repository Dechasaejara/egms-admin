import "server-only";

import { ApiError } from "@/lib/api/client";
import {
  getDeviceMonitor,
  listDeviceMonitorPage,
  loadDeviceMonitorDetail,
  queryDeviceMonitorList,
  type DeviceMonitorFilters,
} from "@/lib/api/device-monitor";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import type { DeviceMonitorRow, Facility, Paginated } from "@/lib/api/types";
import { coerceMonitorRow } from "@/lib/monitor-normalize";
import { listAllFacilities } from "@/lib/platform-lists";
import {
  deviceMonitorRowSchema,
  listDeviceMonitorQuerySchema,
  type ListDeviceMonitorQuery,
} from "@/features/devices/schemas";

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
    if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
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

export {
  getDeviceMonitor,
  listDeviceMonitorPage,
  listOrganizationsForScopePicker,
  loadDeviceMonitorDetail,
  queryDeviceMonitorList,
};
