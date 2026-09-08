import type { ActionState } from "@/lib/actions/state";
import { textField } from "@/lib/validation/form-data";

function text(formData: FormData, name: string) {
  return textField(formData, name);
}

function numberField(formData: FormData, name: string) {
  const raw = text(formData, name);
  if (!raw) return NaN;
  const value = Number(raw);
  return Number.isFinite(value) ? value : NaN;
}

export function buildComplianceRuleExpression(
  category: string,
  formData: FormData,
): { success: true; expression: Record<string, unknown> } | ActionState {
  if (category === "VERIFICATION") {
    const scanCountThreshold = numberField(formData, "scanCountThreshold");
    const scanCountWindowMinutes = numberField(formData, "scanCountWindowMinutes");
    const distanceThresholdKm = numberField(formData, "distanceThresholdKm");
    const travelWindowMinutes = numberField(formData, "travelWindowMinutes");
    const maxTravelSpeedKmh = numberField(formData, "maxTravelSpeedKmh");
    const severity = text(formData, "severity") || "HIGH";

    if (
      [scanCountThreshold, scanCountWindowMinutes, distanceThresholdKm, travelWindowMinutes, maxTravelSpeedKmh].some(
        Number.isNaN,
      )
    ) {
      return { errorKey: "validation.invalidNumber" };
    }

    return {
      success: true,
      expression: {
        scanCountThreshold,
        scanCountWindowMinutes,
        distanceThresholdKm,
        travelWindowMinutes,
        maxTravelSpeedKmh,
        severity,
      },
    };
  }

  const notes = text(formData, "expressionNotes");
  return {
    success: true,
    expression: notes ? { notes } : {},
  };
}

export function verificationExpressionDefaults(expression?: Record<string, unknown> | null) {
  const record = expression ?? {};
  return {
    scanCountThreshold:
      typeof record.scanCountThreshold === "number" ? record.scanCountThreshold : 20,
    scanCountWindowMinutes:
      typeof record.scanCountWindowMinutes === "number" ? record.scanCountWindowMinutes : 1440,
    distanceThresholdKm:
      typeof record.distanceThresholdKm === "number" ? record.distanceThresholdKm : 50,
    travelWindowMinutes:
      typeof record.travelWindowMinutes === "number" ? record.travelWindowMinutes : 60,
    maxTravelSpeedKmh:
      typeof record.maxTravelSpeedKmh === "number" ? record.maxTravelSpeedKmh : 500,
  };
}
