"use server";

import { canSubmitCipWindows, canSubmitMaintenanceWindows, canManageBroadcasts } from "@/lib/auth/permissions";
import {
  cancelBroadcast,
  cancelMaintenanceWindow,
  cancelCipWindow,
  createBroadcast,
  createMaintenanceWindow,
  createCipWindow,
  endBroadcast,
  publishBroadcast,
  setCipWindowRecurrence,
  setMaintenanceWindowRecurrence,
  updateBroadcast,
  type BroadcastInput,
  type ScheduleRecurrenceInput,
  type ScheduleWindowInput,
} from "@/lib/api/platform";
import type { ScheduleRecurrence } from "@/lib/api/types";
import {
  assertBroadcastManage,
  assertCipSubmit,
  assertMaintenanceSubmit,
  isActionState,
  resolveActionUser,
} from "@/lib/actions/action-auth";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { broadcastWindowError } from "@/features/broadcasts/broadcast";
import { addisLocalToIso } from "@/lib/datetime";

function optionalText(formData: FormData, name: string) {
  const value = String(formData.get(name) ?? "").trim();
  return value || undefined;
}

const RECURRENCE = new Set<ScheduleRecurrence>(["ONCE", "DAILY", "WEEKLY", "EVERY_N_DAYS"]);

function readRecurrence(formData: FormData): Pick<ScheduleWindowInput, "recurrence" | "intervalDays"> {
  const raw = optionalText(formData, "recurrence") ?? "ONCE";
  const recurrence = RECURRENCE.has(raw as ScheduleRecurrence)
    ? (raw as ScheduleRecurrence)
    : "ONCE";
  const intervalRaw = optionalText(formData, "intervalDays");
  const intervalDays =
    recurrence === "EVERY_N_DAYS" && intervalRaw ? Number(intervalRaw) : undefined;
  return { recurrence, intervalDays };
}

function readWindow(formData: FormData): ScheduleWindowInput {
  return {
    organizationId: String(formData.get("organizationId") ?? "").trim(),
    startsAt: addisLocalToIso(String(formData.get("startsAt") ?? "")),
    durationMinutes: Number(formData.get("durationMinutes")),
    facilityId: optionalText(formData, "facilityId"),
    productionLineId: optionalText(formData, "productionLineId"),
    notes: optionalText(formData, "notes"),
    ...readRecurrence(formData),
  };
}

function readRecurrenceOnly(formData: FormData): ScheduleRecurrenceInput {
  const { recurrence, intervalDays } = readRecurrence(formData);
  return { recurrence: recurrence ?? "ONCE", intervalDays };
}

function readBroadcast(
  formData: FormData,
  includePublish: boolean,
): { ok: true; input: BroadcastInput } | { ok: false; state: ActionState } {
  const startsAtLocal = String(formData.get("startsAt") ?? "");
  const durationRaw = String(formData.get("durationMinutes") ?? "").trim();
  const windowError = broadcastWindowError(
    startsAtLocal,
    durationRaw,
    formData.get("requiresEnd") === "true",
  );
  if (windowError) return { ok: false, state: { errorKey: windowError } };
  const durationRawChecked = durationRaw;
  const organizationIds = formData
    .getAll("organizationIds")
    .flatMap((value) => String(value).split(/[\s,]+/))
    .map((id) => id.trim())
    .filter(Boolean);
  const cipWindowId = optionalText(formData, "cipWindowId");
  const maintenanceWindowId = optionalText(formData, "maintenanceWindowId");
  return {
    ok: true,
    input: {
      title: String(formData.get("title") ?? "").trim(),
      message: String(formData.get("message") ?? "").trim(),
      mode: String(formData.get("mode") ?? "").trim(),
      audience: String(formData.get("audience") ?? "").trim(),
      startsAt: addisLocalToIso(startsAtLocal),
      durationMinutes: durationRawChecked ? Number(durationRawChecked) : undefined,
      cipWindowId,
      maintenanceWindowId: cipWindowId ? undefined : maintenanceWindowId,
      organizationIds: organizationIds.length ? organizationIds : undefined,
      publish: includePublish ? formData.get("publish") === "true" : undefined,
    },
  };
}

export async function createCipWindowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertCipSubmit(auth);
  if (denied) return denied;
  return runMutation("/schedules", (token) => createCipWindow(token, readWindow(formData)), { authorize: canSubmitCipWindows });
}

export async function cancelCipWindowAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertCipSubmit(auth);
  if (denied) return denied;
  return runMutation(["/schedules", `/schedules/cip/${id}`], (token) => cancelCipWindow(token, id), { authorize: canSubmitCipWindows });
}

export async function setCipWindowRecurrenceAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertCipSubmit(auth);
  if (denied) return denied;
  return runMutation(["/schedules", `/schedules/cip/${id}`], (token) =>
    setCipWindowRecurrence(token, id, readRecurrenceOnly(formData)),
  { authorize: canSubmitCipWindows });
}

export async function createMaintenanceWindowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertMaintenanceSubmit(auth);
  if (denied) return denied;
  return runMutation("/schedules", (token) =>
    createMaintenanceWindow(token, readWindow(formData)),
  { authorize: canSubmitMaintenanceWindows });
}

export async function cancelMaintenanceWindowAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertMaintenanceSubmit(auth);
  if (denied) return denied;
  return runMutation(["/schedules", `/schedules/maintenance/${id}`], (token) =>
    cancelMaintenanceWindow(token, id),
  { authorize: canSubmitMaintenanceWindows });
}

export async function setMaintenanceWindowRecurrenceAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertMaintenanceSubmit(auth);
  if (denied) return denied;
  return runMutation(["/schedules", `/schedules/maintenance/${id}`], (token) =>
    setMaintenanceWindowRecurrence(token, id, readRecurrenceOnly(formData)),
  { authorize: canSubmitMaintenanceWindows });
}

export async function createBroadcastAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertBroadcastManage(auth);
  if (denied) return denied;
  const parsed = readBroadcast(formData, true);
  if (!parsed.ok) return parsed.state;
  return runMutation("/broadcasts", (token) => createBroadcast(token, parsed.input), { authorize: canManageBroadcasts });
}

export async function updateBroadcastAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertBroadcastManage(auth);
  if (denied) return denied;
  const parsed = readBroadcast(formData, false);
  if (!parsed.ok) return parsed.state;
  const { publish: _publish, ...body } = parsed.input;
  return runMutation(`/broadcasts/${id}`, (token) => updateBroadcast(token, id, body), { authorize: canManageBroadcasts });
}

export async function publishBroadcastAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertBroadcastManage(auth);
  if (denied) return denied;
  return runMutation(["/broadcasts", `/broadcasts/${id}`], (token) => publishBroadcast(token, id), { authorize: canManageBroadcasts });
}

export async function endBroadcastAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertBroadcastManage(auth);
  if (denied) return denied;
  return runMutation(["/broadcasts", `/broadcasts/${id}`], (token) => endBroadcast(token, id), {
    layout: true,
    authorize: canManageBroadcasts,

  });
}

export async function cancelBroadcastAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  const auth = await resolveActionUser();
  if (isActionState(auth)) return auth;
  const denied = assertBroadcastManage(auth);
  if (denied) return denied;
  return runMutation(["/broadcasts", `/broadcasts/${id}`], (token) => cancelBroadcast(token, id), {
    layout: true,
    authorize: canManageBroadcasts,

  });
}
