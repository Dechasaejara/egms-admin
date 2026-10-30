import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type {
  Broadcast,
  BroadcastOptions,
  PlatformStatus,
  ScheduleWindow,
} from "@/lib/api/types";

export type ScheduleWindowInput = {
  organizationId: string;
  startsAt: string;
  durationMinutes: number;
  facilityId?: string;
  productionLineId?: string;
  notes?: string;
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
  changeoverWindowId?: string;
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

export function listChangeoverWindows(token: string, filters: ScheduleListFilters = {}) {
  return apiListAll<ScheduleWindow>("/changeover-windows", {
    token,
    query: windowQuery(filters),
  });
}

export function getChangeoverWindow(token: string, id: string) {
  return apiRequest<ScheduleWindow>(`/changeover-windows/${id}`, { token });
}

export function createChangeoverWindow(token: string, input: ScheduleWindowInput) {
  return apiRequest<ScheduleWindow>("/changeover-windows", {
    method: "POST",
    token,
    body: input,
  });
}

export function cancelChangeoverWindow(token: string, id: string) {
  return apiRequest<ScheduleWindow>(`/changeover-windows/${id}/cancel`, {
    method: "POST",
    token,
  });
}

export function getBroadcastOptions(token: string) {
  return apiRequest<BroadcastOptions>("/broadcasts/options", { token });
}

export function listBroadcasts(token: string, status?: string) {
  return apiListAll<Broadcast>("/broadcasts", { token, query: { status } });
}

export function getBroadcast(token: string, id: string) {
  return apiRequest<Broadcast>(`/broadcasts/${id}`, { token });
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
