import type { SystemConfig } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export type SystemConfigValueKind =
  | "maintenance"
  | "retentionDays"
  | "businessStampOrder"
  | "businessLicensing"
  | "businessCompliance"
  | "scalar";

export type MaintenanceModeValue = {
  enabled?: boolean;
  messageEn?: string;
  messageAm?: string;
};

export type MaxIssueQuantity = "max" | number;

export type BusinessStampOrderValue = {
  approvalRequired?: boolean;
  paymentRequired?: boolean;
  paymentTimeoutHours?: number;
  currency?: string;
  maxIssueQuantity?: MaxIssueQuantity;
};

export type BusinessLicensingValue = {
  defaultTermYears?: number;
  autoApprovalEnabled?: boolean;
  expiryWarningDays?: number;
  expireJobEnabled?: boolean;
};

export type BusinessComplianceValue = {
  autoAlertEnabled?: boolean;
  verificationRiskEnabled?: boolean;
};

export type ScalarValueType = "string" | "number" | "boolean";

export const KNOWN_SYSTEM_CONFIG_KEYS = [
  "maintenance.mode",
  "retention.auditDays",
  "retention.verificationDays",
  "retention.notificationDays",
  "business.stampOrder",
  "business.licensing",
  "business.compliance",
] as const;

export function systemConfigValueKind(key: string): SystemConfigValueKind {
  if (key === "maintenance.mode") return "maintenance";
  if (key.startsWith("retention.")) return "retentionDays";
  if (key === "business.stampOrder") return "businessStampOrder";
  if (key === "business.licensing") return "businessLicensing";
  if (key === "business.compliance") return "businessCompliance";
  return "scalar";
}

export function isConfigRedacted(config: SystemConfig) {
  if (config.redacted || config.isSensitive) return true;
  const value = config.value;
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      "redacted" in value &&
      (value as { redacted?: boolean }).redacted,
  );
}

export function maintenanceFromValue(value: unknown): MaintenanceModeValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { enabled: false, messageEn: "", messageAm: "" };
  }
  const record = value as Record<string, unknown>;
  return {
    enabled: Boolean(record.enabled),
    messageEn: typeof record.messageEn === "string" ? record.messageEn : "",
    messageAm: typeof record.messageAm === "string" ? record.messageAm : "",
  };
}

export function retentionDaysFromValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof (value as { days?: unknown }).days === "number"
  ) {
    return (value as { days: number }).days;
  }
  return 0;
}

function recordFromValue(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

export function maxIssueQuantityFromValue(value: unknown): MaxIssueQuantity {
  if (value === "max" || value == null || value === "") return "max";
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const parsed = Number(value);
    if (parsed > 0) return parsed;
  }
  return "max";
}

export function businessStampOrderFromValue(value: unknown): BusinessStampOrderValue {
  const record = recordFromValue(value);
  return {
    approvalRequired: Boolean(record.approvalRequired),
    paymentRequired: Boolean(record.paymentRequired),
    paymentTimeoutHours:
      typeof record.paymentTimeoutHours === "number"
        ? record.paymentTimeoutHours
        : Number(record.paymentTimeoutHours) || 0,
    currency: typeof record.currency === "string" ? record.currency : "ETB",
    maxIssueQuantity: maxIssueQuantityFromValue(record.maxIssueQuantity),
  };
}

export function businessLicensingFromValue(value: unknown): BusinessLicensingValue {
  const record = recordFromValue(value);
  return {
    defaultTermYears:
      typeof record.defaultTermYears === "number"
        ? record.defaultTermYears
        : Number(record.defaultTermYears) || 1,
    autoApprovalEnabled: Boolean(record.autoApprovalEnabled),
    expiryWarningDays:
      typeof record.expiryWarningDays === "number"
        ? record.expiryWarningDays
        : Number(record.expiryWarningDays) || 30,
    expireJobEnabled: record.expireJobEnabled !== false,
  };
}

export function businessComplianceFromValue(value: unknown): BusinessComplianceValue {
  const record = recordFromValue(value);
  return {
    autoAlertEnabled: record.autoAlertEnabled !== false,
    verificationRiskEnabled: record.verificationRiskEnabled !== false,
  };
}

export function inferScalarValueType(value: unknown): ScalarValueType {
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return "number";
  return "string";
}

export function scalarDisplayValue(value: unknown, type: ScalarValueType): string {
  if (value === undefined || value === null) return "";
  if (type === "boolean") return value ? "true" : "false";
  return String(value);
}

export function formatConfigValue(config: SystemConfig, locale: Locale) {
  if (isConfigRedacted(config)) return t(locale, "admin.redacted");

  const kind = systemConfigValueKind(config.key);
  const value = config.value;

  if (kind === "maintenance") {
    const maintenance = maintenanceFromValue(value);
    return maintenance.enabled
      ? t(locale, "admin.maintenanceEnabled")
      : t(locale, "admin.maintenanceDisabled");
  }

  if (kind === "retentionDays") {
    const days = retentionDaysFromValue(value);
    return t(locale, "admin.retentionDaysValue", { days: String(days) });
  }

  if (kind === "businessStampOrder") {
    const business = businessStampOrderFromValue(value);
    const cap = business.maxIssueQuantity ?? "max";
    return t(locale, "admin.businessStampOrderSummary", {
      currency: business.currency ?? "ETB",
      hours: String(business.paymentTimeoutHours ?? 0),
      cap: cap === "max" ? t(locale, "admin.maxIssueQuantityMax") : String(cap),
    });
  }

  if (kind === "businessLicensing") {
    const business = businessLicensingFromValue(value);
    return t(locale, "admin.businessLicensingSummary", {
      years: String(business.defaultTermYears ?? 0),
    });
  }

  if (kind === "businessCompliance") {
    const business = businessComplianceFromValue(value);
    return business.verificationRiskEnabled
      ? t(locale, "admin.businessComplianceOn")
      : t(locale, "admin.businessComplianceOff");
  }

  const type = inferScalarValueType(value);
  return scalarDisplayValue(value, type) || "—";
}
