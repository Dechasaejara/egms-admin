import type { BroadcastModeOption, BroadcastAudienceOption, ScheduleWindow } from "@/lib/api/types";
import { addisLocalToIso } from "@/lib/datetime";

export const BROADCAST_MIN_MINUTES = 15;
export const BROADCAST_RESTRICTED_MAX_MINUTES = 72 * 60;
export const BROADCAST_OPEN_MAX_MINUTES = 30 * 24 * 60;
export const BROADCAST_MAX_LEAD_MS = 180 * 24 * 60 * 60 * 1000;

const ORG_AUDIENCES = new Set(["TAXPAYER_ORGS", "ALL_USERS"]);

export type BroadcastChoice = {
  code: string;
  summary?: string;
  requiresEnd?: boolean;
};

export function asBroadcastChoice(
  value: string | BroadcastModeOption | BroadcastAudienceOption,
): BroadcastChoice {
  if (typeof value === "string") return { code: value };
  const record = value as BroadcastModeOption & BroadcastAudienceOption;
  return {
    code: record.code || record.mode || record.value || record.audience || "",
    summary: record.summary || record.description,
    requiresEnd: record.requiresEnd,
  };
}

export function audienceAllowsOrganizations(audience: string) {
  return ORG_AUDIENCES.has(audience);
}

export function broadcastWindowError(
  startsAtLocal: string,
  durationRaw: string,
  requiresEnd: boolean,
) {
  const iso = addisLocalToIso(startsAtLocal);
  if (!iso) return "platform.broadcastStartPast";
  const start = new Date(iso).getTime();
  if (Number.isNaN(start)) return "platform.broadcastStartPast";
  if (start < Date.now() - 60_000) return "platform.broadcastStartPast";
  if (start > Date.now() + BROADCAST_MAX_LEAD_MS) return "platform.broadcastStartTooFar";
  if (!durationRaw) return requiresEnd ? "platform.broadcastDurationRequired" : null;
  const minutes = Number(durationRaw);
  const max = requiresEnd ? BROADCAST_RESTRICTED_MAX_MINUTES : BROADCAST_OPEN_MAX_MINUTES;
  if (!Number.isFinite(minutes) || minutes < BROADCAST_MIN_MINUTES || minutes > max) {
    return "platform.broadcastDurationRange";
  }
  return null;
}

export function windowLinkValue(row: {
  cipWindowId?: string | null;
  maintenanceWindowId?: string | null;
  changeoverWindowId?: string | null;
}) {
  if (row.cipWindowId) return `cip:${row.cipWindowId}`;
  const maintenanceId = row.maintenanceWindowId ?? row.changeoverWindowId;
  if (maintenanceId) return `maintenance:${maintenanceId}`;
  return "";
}

export function findLinkedWindow(
  options: {
    upcomingCipWindows?: ScheduleWindow[];
    upcomingMaintenanceWindows?: ScheduleWindow[];
    upcomingChangeoverWindows?: ScheduleWindow[];
  },
  link: string,
) {
  if (link.startsWith("cip:")) {
    return options.upcomingCipWindows?.find((item) => item.id === link.slice(4));
  }
  const maintenanceRows =
    options.upcomingMaintenanceWindows ?? options.upcomingChangeoverWindows ?? [];
  if (link.startsWith("maintenance:")) {
    return maintenanceRows.find((item) => item.id === link.slice(12));
  }
  if (link.startsWith("changeover:")) {
    return maintenanceRows.find((item) => item.id === link.slice(11));
  }
  return undefined;
}
