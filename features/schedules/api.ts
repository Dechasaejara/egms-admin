import "server-only";

import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  getCipWindow,
  getMaintenanceWindow,
  listCipWindows,
  listMaintenanceWindows,
} from "@/lib/api/platform";
import type { Facility, ScheduleWindow } from "@/lib/api/types";
import {
  listSchedulesQuerySchema,
  scheduleWindowSchema,
  type ListSchedulesQuery,
} from "@/features/schedules/schemas";

function logScheduleParseFailure(scope: string, error: unknown) {
  console.error(`Schedule ${scope} failed schema parse`, error);
}

function keepWindow(scope: string, row: ScheduleWindow): ScheduleWindow {
  const parsed = scheduleWindowSchema.safeParse(row);
  if (!parsed.success) {
    logScheduleParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function windowFilters(query: ListSchedulesQuery) {
  const upcoming = query.status !== "CANCELLED";
  return {
    organizationId: query.organizationId,
    upcoming,
    status: upcoming ? undefined : "CANCELLED",
  };
}

export async function listCipWindowsForFeature(
  token: string,
  filters: ListSchedulesQuery | Record<string, unknown> = {},
): Promise<ScheduleWindow[]> {
  const query = listSchedulesQuerySchema.parse(filters);
  const rows = await listCipWindows(token, windowFilters(query));
  return rows.map((row) => keepWindow("cip list row", row));
}

export async function listMaintenanceWindowsForFeature(
  token: string,
  filters: ListSchedulesQuery | Record<string, unknown> = {},
): Promise<ScheduleWindow[]> {
  const query = listSchedulesQuerySchema.parse(filters);
  const rows = await listMaintenanceWindows(token, windowFilters(query));
  return rows.map((row) => keepWindow("maintenance list row", row));
}

export async function getCipWindowForFeature(
  token: string,
  id: string,
): Promise<ScheduleWindow> {
  return keepWindow("cip detail", await getCipWindow(token, id));
}

export async function getMaintenanceWindowForFeature(
  token: string,
  id: string,
): Promise<ScheduleWindow> {
  return keepWindow("maintenance detail", await getMaintenanceWindow(token, id));
}

export function listScheduleFacilitiesForFeature(
  token: string,
  organizationId: string,
): Promise<Facility[]> {
  return listFacilities(token, organizationId);
}

export {
  getCipWindow,
  getMaintenanceWindow,
  listCipWindows,
  listFacilities,
  listMaintenanceWindows,
  listOrganizationsForScopePicker,
};
