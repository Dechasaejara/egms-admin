import type { SystemConfig } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export type SystemConfigValueKind =
  | "maintenance"
  | "retentionDays"
  | "businessStampOrder"
  | "businessLicensing"
  | "businessCompliance"
  | "businessStampAccounting"
  | "opsDotcode"
  | "scalar";

export type MaintenanceModeValue = {
  enabled?: boolean;
  messageEn?: string;
  messageAm?: string;
};

export type MaxIssueQuantity = "max" | number;

export type BillingCadence = "DAILY" | "MONTHLY" | "QUARTERLY" | "YEARLY";

export const BILLING_CADENCES: BillingCadence[] = [
  "DAILY",
  "MONTHLY",
  "QUARTERLY",
  "YEARLY",
];

export type ProductUnitPrice = {
  productId: string;
  amount: number;
};

export type BusinessStampOrderValue = {
  approvalRequired?: boolean;
  paymentRequired?: boolean;
  paymentTimeoutHours?: number;
  currency?: string;
  maxIssueQuantity?: MaxIssueQuantity;
  autoGenerateEnabled?: boolean;
  autoGenerateSerializationRuleId?: string | null;
  billingMode?: "POST_ACTIVATION";
  billingCadence?: BillingCadence;
  amountPerActivatedStamp?: number;
  productUnitPrices?: ProductUnitPrice[];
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

export type BusinessStampAccountingValue = {
  cadence?: BillingCadence;
  varianceAlertEnabled?: boolean;
};

export type OpsDotcodeValue = {
  syncGenerateCap?: number;
  /** Printed QR offline verify — wave 9 `ops.dotcode.offlineQrVerify`. */
  offlineQrVerify?: boolean;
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
  "business.stampAccounting",
  "ops.dotcode",
] as const;

export function systemConfigValueKind(key: string): SystemConfigValueKind {
  if (key === "maintenance.mode") return "maintenance";
  if (key.startsWith("retention.")) return "retentionDays";
  if (key === "business.stampOrder") return "businessStampOrder";
  if (key === "business.licensing") return "businessLicensing";
  if (key === "business.compliance") return "businessCompliance";
  if (key === "business.stampAccounting") return "businessStampAccounting";
  if (key === "ops.dotcode") return "opsDotcode";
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

function cadenceFromValue(value: unknown): BillingCadence {
  if (
    value === "DAILY" ||
    value === "MONTHLY" ||
    value === "QUARTERLY" ||
    value === "YEARLY"
  ) {
    return value;
  }
  return "MONTHLY";
}

export function productUnitPricesFromValue(value: unknown): ProductUnitPrice[] {
  if (!Array.isArray(value)) return [];
  const rows: ProductUnitPrice[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const productId = (row as { productId?: unknown }).productId;
    const amount = (row as { amount?: unknown }).amount;
    const numeric = typeof amount === "number" ? amount : Number(amount);
    if (typeof productId !== "string" || !Number.isFinite(numeric) || numeric < 0) continue;
    rows.push({ productId, amount: numeric });
  }
  return rows;
}

export function formatProductUnitPrices(rows: ProductUnitPrice[] | undefined) {
  return (rows ?? []).map((row) => `${row.productId} ${row.amount}`).join("\n");
}

export function businessStampOrderFromValue(value: unknown): BusinessStampOrderValue {
  const record = recordFromValue(value);
  const amount = record.amountPerActivatedStamp;
  const numeric = typeof amount === "number" ? amount : Number(amount);
  return {
    approvalRequired: Boolean(record.approvalRequired),
    paymentRequired: Boolean(record.paymentRequired),
    paymentTimeoutHours:
      typeof record.paymentTimeoutHours === "number"
        ? record.paymentTimeoutHours
        : Number(record.paymentTimeoutHours) || 0,
    currency: typeof record.currency === "string" ? record.currency : "ETB",
    maxIssueQuantity: maxIssueQuantityFromValue(record.maxIssueQuantity),
    autoGenerateEnabled: Boolean(record.autoGenerateEnabled),
    autoGenerateSerializationRuleId:
      typeof record.autoGenerateSerializationRuleId === "string"
        ? record.autoGenerateSerializationRuleId
        : record.autoGenerateSerializationRuleId === null
          ? null
          : undefined,
    billingMode: "POST_ACTIVATION",
    billingCadence: cadenceFromValue(record.billingCadence),
    amountPerActivatedStamp: Number.isFinite(numeric) && numeric >= 0 ? numeric : 0,
    productUnitPrices: productUnitPricesFromValue(record.productUnitPrices),
  };
}

/** Preserve unknown gateway fields when upserting `business.stampOrder`. */
export function businessStampOrderValueForPut(
  current: unknown,
  patch: Partial<BusinessStampOrderValue>,
): Record<string, unknown> {
  const base = recordFromValue(current);
  const parsed = businessStampOrderFromValue(current);
  return {
    ...base,
    approvalRequired: parsed.approvalRequired ?? false,
    paymentRequired: parsed.paymentRequired ?? false,
    paymentTimeoutHours: parsed.paymentTimeoutHours ?? 72,
    currency: parsed.currency ?? "ETB",
    maxIssueQuantity: parsed.maxIssueQuantity ?? "max",
    billingMode: "POST_ACTIVATION",
    billingCadence: parsed.billingCadence ?? "MONTHLY",
    amountPerActivatedStamp: parsed.amountPerActivatedStamp ?? 0,
    productUnitPrices: parsed.productUnitPrices ?? [],
    autoGenerateEnabled: parsed.autoGenerateEnabled ?? false,
    autoGenerateSerializationRuleId:
      parsed.autoGenerateSerializationRuleId ?? null,
    ...patch,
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

export function businessStampAccountingFromValue(
  value: unknown,
): BusinessStampAccountingValue {
  const record = recordFromValue(value);
  return {
    cadence: cadenceFromValue(record.cadence),
    varianceAlertEnabled: Boolean(record.varianceAlertEnabled),
  };
}

export function opsDotcodeFromValue(value: unknown): OpsDotcodeValue {
  const record = recordFromValue(value);
  const cap = record.syncGenerateCap;
  const numeric = typeof cap === "number" ? cap : Number(cap);
  return {
    syncGenerateCap: Number.isInteger(numeric) && numeric >= 1 && numeric <= 5000 ? numeric : 500,
    offlineQrVerify: record.offlineQrVerify === true,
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
      cadence: business.billingCadence ?? "MONTHLY",
    });
  }

  if (kind === "businessStampAccounting") {
    const accounting = businessStampAccountingFromValue(value);
    return t(locale, "admin.stampAccountingSummary", {
      cadence: accounting.cadence ?? "MONTHLY",
    });
  }

  if (kind === "opsDotcode") {
    const dotcode = opsDotcodeFromValue(value);
    return t(locale, "admin.opsDotcodeSummary", {
      cap: String(dotcode.syncGenerateCap ?? 500),
      qr: dotcode.offlineQrVerify
        ? t(locale, "admin.offlineQrVerifyOnShort")
        : t(locale, "admin.offlineQrVerifyOffShort"),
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
