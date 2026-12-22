"use server";

import {
  createOfficerDeviceEnrollmentToken,
  registerOfficerDevice,
  reassignOfficerDevice,
  resetOfficerDeviceEnrollment,
} from "@/features/officer-devices/api";
import { officerEnrollmentPayloadFromTokenResponse } from "@/features/officer-devices/officer-enrollment-payload";
import { denyUnauthorizedMutation, mutationError, type ActionState } from "@/lib/actions/state";
import {
  canIssueOfficerEnrollmentToken,
  canReassignOfficerDevice,
  canRegisterOfficerDevice,
} from "@/lib/auth/permissions";
import { withAccessToken } from "@/lib/dal";
import { revalidatePath } from "next/cache";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

function optionalText(formData: FormData, name: string) {
  const value = text(formData, name);
  return value || undefined;
}

export async function registerOfficerDeviceAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canRegisterOfficerDevice);
  if (denied) return denied;
  const officerId = text(formData, "officerId");
  const paths = ["/officer-devices", officerId ? `/users/${officerId}` : ""].filter(Boolean);
  try {
    const device = await withAccessToken(
      (token) =>
        registerOfficerDevice(token, {
          deviceCode: text(formData, "deviceCode"),
          displayName: text(formData, "displayName"),
          officerId,
          manufacturerSerial: optionalText(formData, "manufacturerSerial"),
        }),
      { persist: true },
    );
    for (const path of paths) revalidatePath(path);
    return {
      ok: true,
      okKey: device.replacesDeviceId
        ? "officerDevices.registerReplacesHint"
        : "officerDevices.registered",
      detailHref: `/officer-devices/${device.id}`,
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function issueOfficerDeviceEnrollmentTokenAction(
  deviceId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canIssueOfficerEnrollmentToken);
  if (denied) return denied;
  const expiresRaw = optionalText(formData, "expiresInMinutes");
  const expiresInMinutes = expiresRaw ? Number(expiresRaw) : undefined;
  try {
    const payload = await withAccessToken(
      (token) =>
        createOfficerDeviceEnrollmentToken(token, deviceId, {
          expiresInMinutes,
        }),
      { persist: true },
    );
    return {
      ok: true,
      okKey: "officerDevices.tokenIssued",
      reveal: officerEnrollmentPayloadFromTokenResponse(payload),
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function resetOfficerDeviceEnrollmentAction(
  deviceId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canReassignOfficerDevice);
  if (denied) return denied;
  const reason = text(formData, "reason");
  if (reason.length < 10 || reason.length > 300) {
    return { ok: false, errorKey: "officerDevices.resetReasonInvalid" };
  }
  const expiresRaw = optionalText(formData, "expiresInMinutes");
  const expiresInMinutes = expiresRaw ? Number(expiresRaw) : undefined;
  try {
    const payload = await withAccessToken(
      (token) =>
        resetOfficerDeviceEnrollment(token, deviceId, {
          reason,
          expiresInMinutes,
        }),
      { persist: true },
    );
    revalidatePath(`/officer-devices/${deviceId}`);
    revalidatePath("/officer-devices");
    return {
      ok: true,
      okKey: "officerDevices.resetIssued",
      reveal: officerEnrollmentPayloadFromTokenResponse(payload),
    };
  } catch (error) {
    return mutationError(error);
  }
}

export async function reassignOfficerDeviceAction(
  deviceId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const denied = await denyUnauthorizedMutation(canReassignOfficerDevice);
  if (denied) return denied;
  const officerId = text(formData, "officerId");
  try {
    const device = await withAccessToken(
      (token) => reassignOfficerDevice(token, deviceId, officerId),
      { persist: true },
    );
    revalidatePath(`/officer-devices/${deviceId}`);
    revalidatePath("/officer-devices");
    return {
      ok: true,
      okKey: device.revokedDeviceId
        ? "officerDevices.reassignRevokedHint"
        : "officerDevices.reassigned",
    };
  } catch (error) {
    return mutationError(error);
  }
}
