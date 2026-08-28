"use server";

import {
  createSuspiciousReport,
  getSuspiciousReportStatus,
  updateSuspiciousReport,
  updateVerificationRiskConfig,
  verifyField,
  verifyPublic,
} from "@/lib/api/verification";
import {
  mutationError,
  runMutation,
  type ActionState,
} from "@/lib/actions/state";
import { withAccessToken } from "@/lib/dal";

export async function publicVerifyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { result?: unknown }> {
  try {
    const result = await verifyPublic({
      identifier: String(formData.get("identifier") ?? "").trim(),
    });
    return { ok: true, result };
  } catch (error) {
    return mutationError(error);
  }
}

export async function fieldVerifyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { result?: unknown }> {
  try {
    const result = await withAccessToken(
      (token) =>
        verifyField(token, {
          identifier: String(formData.get("identifier") ?? "").trim(),
        }),
      { persist: true },
    );
    return { ok: true, result };
  } catch (error) {
    return mutationError(error);
  }
}

export async function reportSuspiciousAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { result?: unknown }> {
  try {
    const result = await createSuspiciousReport({
      identifier: String(formData.get("identifier") ?? "").trim(),
      reason: String(formData.get("reason") ?? "").trim(),
      description: String(formData.get("description") ?? "") || undefined,
    });
    return { ok: true, result };
  } catch (error) {
    return mutationError(error);
  }
}

export async function lookupReportAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState & { result?: unknown }> {
  try {
    const result = await getSuspiciousReportStatus(
      String(formData.get("publicReference") ?? "").trim(),
    );
    return { ok: true, result };
  } catch (error) {
    return mutationError(error);
  }
}

export async function updateReportStatusAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation("/verification", (token) =>
    updateSuspiciousReport(token, id, String(formData.get("status") ?? "")),
  );
}

export async function updateRiskConfigAction(
  _prev: ActionState,
  formData: FormData,
) {
  return runMutation("/verification", (token) =>
    updateVerificationRiskConfig(token, {
      scanCountThreshold: Number(formData.get("scanCountThreshold")),
      scanCountWindowMinutes: Number(formData.get("scanCountWindowMinutes")),
      distanceThresholdKm: Number(formData.get("distanceThresholdKm")),
      travelWindowMinutes: Number(formData.get("travelWindowMinutes")),
      maxTravelSpeedKmh: Number(formData.get("maxTravelSpeedKmh")),
      severity: String(formData.get("severity") ?? "HIGH"),
    }),
  );
}
