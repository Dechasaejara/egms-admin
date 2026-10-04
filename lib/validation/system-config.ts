import type { ActionState } from "@/lib/actions/state";
import {
  businessComplianceFromValue,
  businessLicensingFromValue,
  businessStampOrderFromValue,
  inferScalarValueType,
  systemConfigValueKind,
  type ScalarValueType,
} from "@/lib/system-config";
import {
  requirePositiveNumber,
  requireTextValue,
  textField,
} from "@/lib/validation/form-data";

function text(formData: FormData, name: string) {
  return textField(formData, name);
}

function positiveNumber(formData: FormData, name: string, errorKey: string) {
  const result = requirePositiveNumber(formData, name, errorKey);
  return typeof result === "number" ? result : result;
}

export function parseSystemConfigValueFromForm(
  formData: FormData,
  key: string,
): { success: true; value: unknown } | ActionState {
  const kind = systemConfigValueKind(key);

  if (kind === "maintenance") {
    return {
      success: true,
      value: {
        enabled: formData.get("valueEnabled") === "on",
        messageEn: text(formData, "valueMessageEn"),
        messageAm: text(formData, "valueMessageAm"),
      },
    };
  }

  if (kind === "retentionDays") {
    const days = requirePositiveNumber(
      formData,
      "valueDays",
      "validation.requiredRetentionDays",
    );
    if (typeof days !== "number") return days;
    return { success: true, value: { days } };
  }

  if (kind === "businessStampOrder") {
    const paymentTimeoutHours = positiveNumber(
      formData,
      "paymentTimeoutHours",
      "admin.paymentTimeoutRequired",
    );
    if (typeof paymentTimeoutHours !== "number") return paymentTimeoutHours;
    let maxIssueQuantity: "max" | number = "max";
    if (formData.get("maxIssueQuantityMode") === "number") {
      const cap = positiveNumber(
        formData,
        "maxIssueQuantity",
        "admin.maxIssueQuantityRequired",
      );
      if (typeof cap !== "number") return cap;
      if (!Number.isInteger(cap)) return { errorKey: "admin.maxIssueQuantityRequired" };
      maxIssueQuantity = cap;
    }
    return {
      success: true,
      value: {
        approvalRequired: formData.get("approvalRequired") === "on",
        paymentRequired: formData.get("paymentRequired") === "on",
        paymentTimeoutHours,
        currency: text(formData, "currency") || "ETB",
        maxIssueQuantity,
      },
    };
  }

  if (kind === "businessLicensing") {
    const defaultTermYears = positiveNumber(
      formData,
      "defaultTermYears",
      "admin.defaultTermYearsRequired",
    );
    if (typeof defaultTermYears !== "number") return defaultTermYears;
    const expiryWarningDays = positiveNumber(
      formData,
      "expiryWarningDays",
      "admin.expiryWarningDaysRequired",
    );
    if (typeof expiryWarningDays !== "number") return expiryWarningDays;
    return {
      success: true,
      value: {
        defaultTermYears,
        autoApprovalEnabled: formData.get("autoApprovalEnabled") === "on",
        expiryWarningDays,
        expireJobEnabled: formData.get("expireJobEnabled") === "on",
      },
    };
  }

  if (kind === "businessCompliance") {
    return {
      success: true,
      value: {
        autoAlertEnabled: formData.get("autoAlertEnabled") === "on",
        verificationRiskEnabled: formData.get("verificationRiskEnabled") === "on",
      },
    };
  }

  const valueType = text(formData, "valueType") as ScalarValueType;
  if (valueType === "boolean") {
    return { success: true, value: formData.get("valueBoolean") === "on" };
  }
  if (valueType === "number") {
    const raw = text(formData, "valueNumber");
    if (!raw) return { errorKey: "validation.requiredValue" };
    const value = Number(raw);
    if (!Number.isFinite(value)) return { errorKey: "validation.invalidNumber" };
    return { success: true, value };
  }

  const valueText = requireTextValue(formData, "valueText", "validation.requiredValue");
  if (typeof valueText !== "string") return valueText;
  return { success: true, value: valueText };
}

export function defaultScalarValueType(value: unknown): ScalarValueType {
  return inferScalarValueType(value);
}
