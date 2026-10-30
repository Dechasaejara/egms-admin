"use server";

import {
  cancelBroadcast,
  cancelChangeoverWindow,
  cancelCipWindow,
  createBroadcast,
  createChangeoverWindow,
  createCipWindow,
  endBroadcast,
  publishBroadcast,
  updateBroadcast,
  type BroadcastInput,
  type ScheduleWindowInput,
} from "@/lib/api/platform";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { broadcastWindowError } from "@/lib/broadcast";
import { addisLocalToIso } from "@/lib/datetime";

function optionalText(formData: FormData, name: string) {
  const value = String(formData.get(name) ?? "").trim();
  return value || undefined;
}

function readWindow(formData: FormData): ScheduleWindowInput {
  return {
    organizationId: String(formData.get("organizationId") ?? "").trim(),
    startsAt: addisLocalToIso(String(formData.get("startsAt") ?? "")),
    durationMinutes: Number(formData.get("durationMinutes")),
    facilityId: optionalText(formData, "facilityId"),
    productionLineId: optionalText(formData, "productionLineId"),
    notes: optionalText(formData, "notes"),
  };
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
  const changeoverWindowId = optionalText(formData, "changeoverWindowId");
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
      changeoverWindowId: cipWindowId ? undefined : changeoverWindowId,
      organizationIds: organizationIds.length ? organizationIds : undefined,
      publish: includePublish ? formData.get("publish") === "true" : undefined,
    },
  };
}

export async function createCipWindowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/schedules", (token) => createCipWindow(token, readWindow(formData)));
}

export async function cancelCipWindowAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/schedules", `/schedules/cip/${id}`], (token) => cancelCipWindow(token, id));
}

export async function createChangeoverWindowAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runMutation("/schedules", (token) =>
    createChangeoverWindow(token, readWindow(formData)),
  );
}

export async function cancelChangeoverWindowAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/schedules", `/schedules/changeover/${id}`], (token) =>
    cancelChangeoverWindow(token, id),
  );
}

export async function createBroadcastAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = readBroadcast(formData, true);
  if (!parsed.ok) return parsed.state;
  return runMutation("/broadcasts", (token) => createBroadcast(token, parsed.input));
}

export async function updateBroadcastAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = readBroadcast(formData, false);
  if (!parsed.ok) return parsed.state;
  const { publish: _publish, ...body } = parsed.input;
  return runMutation(`/broadcasts/${id}`, (token) => updateBroadcast(token, id, body));
}

export async function publishBroadcastAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/broadcasts", `/broadcasts/${id}`], (token) => publishBroadcast(token, id));
}

export async function endBroadcastAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/broadcasts", `/broadcasts/${id}`], (token) => endBroadcast(token, id), {
    layout: true,
  });
}

export async function cancelBroadcastAction(
  id: string,
  _prev: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  return runMutation(["/broadcasts", `/broadcasts/${id}`], (token) => cancelBroadcast(token, id), {
    layout: true,
  });
}
