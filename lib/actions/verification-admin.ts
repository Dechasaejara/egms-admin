"use server";

import { updateVerificationRiskConfig } from "@/lib/api/verification-admin";
import type { VerificationRiskConfig } from "@/lib/api/types";
import { runMutation, type ActionState } from "@/lib/actions/state";
import { requireAll, textField } from "@/lib/validation/form-data";

function numberField(formData: FormData, name: string) {
  const raw = textField(formData, name);
  const value = Number(raw);
  return Number.isFinite(value) ? value : NaN;
}

export async function updateVerificationRiskConfigAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "scanCountThreshold", errorKey: "verification.scanCount" },
    { name: "scanCountWindowMinutes", errorKey: "verification.scanWindow" },
    { name: "distanceThresholdKm", errorKey: "verification.distance" },
    { name: "travelWindowMinutes", errorKey: "verification.travelWindow" },
    { name: "maxTravelSpeedKmh", errorKey: "verification.maxSpeed" },
    { name: "severity", errorKey: "verification.severity" },
  ]);
  if (required) return required;

  const input: VerificationRiskConfig = {
    scanCountThreshold: numberField(formData, "scanCountThreshold"),
    scanCountWindowMinutes: numberField(formData, "scanCountWindowMinutes"),
    distanceThresholdKm: numberField(formData, "distanceThresholdKm"),
    travelWindowMinutes: numberField(formData, "travelWindowMinutes"),
    maxTravelSpeedKmh: numberField(formData, "maxTravelSpeedKmh"),
    severity: textField(formData, "severity"),
  };

  if (Object.values(input).some((value) => typeof value === "number" && Number.isNaN(value))) {
    return { errorKey: "validation.invalidNumber" };
  }

  return runMutation(["/verification/risk", "/verification/analytics"], (token) =>
    updateVerificationRiskConfig(token, input),
  { okKey: "toast.verificationRiskSaved" });
}
