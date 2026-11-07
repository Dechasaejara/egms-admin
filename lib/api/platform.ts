import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type {
  Broadcast,
  BroadcastOptions,
  PlatformStatus,
  ScheduleRecurrence,
  ScheduleWindow,
} from "@/lib/api/types";

export type ScheduleWindowInput = {
  organizationId: string;
  startsAt: string;
  durationMinutes: number;
  facilityId?: string;
  productionLineId?: string;
  notes?: string;
  recurrence?: ScheduleRecurrence;
  intervalDays?: number;
};

export type ScheduleRecurrenceInput = {
  recurrence: ScheduleRecurrence;
  intervalDays?: number;
};

export type ScheduleListFilters = {
  organizationId?: string;
  status?: string;
  upcoming?: boolean;
};

export type BroadcastInput = {
  title: string;
  message: string;
  mode: string;
  audience: string;
  startsAt: string;
  endsAt?: string;
  durationMinutes?: number;
  cipWindowId?: string;
  maintenanceWindowId?: string;
  organizationIds?: string[];
  publish?: boolean;
};

export async function readSystemStatus(): Promise<PlatformStatus | null> {
  try {
    return await apiRequest<PlatformStatus>("/system/status", { cache: "no-store" });
  } catch {
    return null;
  }
}

function windowQuery(filters: ScheduleListFilters) {
  return {
    organizationId: filters.organizationId,
    status: filters.upcoming ? undefined : filters.status,
    upcoming: filters.upcoming ? "true" : undefined,
  };
}

export function listCipWindows(token: string, filters: ScheduleListFilters = {}) {
  return apiListAll<ScheduleWindow>("/cip-windows", { token, query: windowQuery(filters) });
}

export function getCipWindow(token: string, id: string) {
  return apiRequest<ScheduleWindow>(`/cip-windows/${id}`, { token });
}

export function createCipWindow(token: string, input: ScheduleWindowInput) {
  return apiRequest<ScheduleWindow>("/cip-windows", { method: "POST", token, body: input });
}

export function cancelCipWindow(token: string, id: string) {
  return apiRequest<ScheduleWindow>(`/cip-windows/${id}/cancel`, { method: "POST", token });
}

export function setCipWindowRecurrence(token: string, id: string, input: ScheduleRecurrenceInput) {
  return apiRequest<ScheduleWindow>(`/cip-windows/${id}/recurrence`, {
    method: "POST",
    token,
    body: input,
  });
}

/** docs/update 11/23-platform-mode.md — maintenance windows (formerly changeover). */
export function listMaintenanceWindows(token: string, filters: ScheduleListFilters = {}) {
  return apiListAll<ScheduleWindow>("/maintenance-windows", {
    token,
    query: windowQuery(filters),
  });
}

export function getMaintenanceWindow(token: string, id: string) {
  return apiRequest<ScheduleWindow>(`/maintenance-windows/${id}`, { token });
}

export function createMaintenanceWindow(token: string, input: ScheduleWindowInput) {
  return apiRequest<ScheduleWindow>("/maintenance-windows", {
    method: "POST",
    token,
    body: input,
  });
}

export function cancelMaintenanceWindow(token: string, id: string) {
  return apiRequest<ScheduleWindow>(`/maintenance-windows/${id}/cancel`, {
    method: "POST",
    token,
  });
}

export function setMaintenanceWindowRecurrence(
  token: string,
  id: string,
  input: ScheduleRecurrenceInput,
) {
  return apiRequest<ScheduleWindow>(`/maintenance-windows/${id}/recurrence`, {
    method: "POST",
    token,
    body: input,
  });
}

function normalizeBroadcastOptions(options: BroadcastOptions): BroadcastOptions {
  return {
    ...options,
    upcomingMaintenanceWindows:
      options.upcomingMaintenanceWindows ??
      options.upcomingChangeoverWindows ??
      [],
  };
}

function normalizeBroadcast(row: Broadcast): Broadcast {
  return {
    ...row,
    maintenanceWindowId: row.maintenanceWindowId ?? row.changeoverWindowId ?? null,
  };
}

export async function getBroadcastOptions(token: string) {
  const options = await apiRequest<BroadcastOptions>("/broadcasts/options", { token });
  return normalizeBroadcastOptions(options);
}

export async function listBroadcasts(token: string, status?: string) {
  const rows = await apiListAll<Broadcast>("/broadcasts", { token, query: { status } });
  return rows.map(normalizeBroadcast);
}

export async function getBroadcast(token: string, id: string) {
  const row = await apiRequest<Broadcast>(`/broadcasts/${id}`, { token });
  return normalizeBroadcast(row);
}

export function createBroadcast(token: string, input: BroadcastInput) {
  return apiRequest<Broadcast>("/broadcasts", { method: "POST", token, body: input });
}

export function updateBroadcast(token: string, id: string, input: Omit<BroadcastInput, "publish">) {
  return apiRequest<Broadcast>(`/broadcasts/${id}`, { method: "PATCH", token, body: input });
}

export function publishBroadcast(token: string, id: string) {
  return apiRequest<Broadcast>(`/broadcasts/${id}/publish`, { method: "POST", token });
}

export function endBroadcast(token: string, id: string) {
  return apiRequest<Broadcast>(`/broadcasts/${id}/end`, { method: "POST", token });
}

export function cancelBroadcast(token: string, id: string) {
  return apiRequest<Broadcast>(`/broadcasts/${id}/cancel`, { method: "POST", token });
}
