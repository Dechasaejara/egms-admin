import type { ActionState } from "@/lib/actions/state";
import {
  BILLING_CADENCES,
  inferScalarValueType,
  systemConfigValueKind,
  type BillingCadence,
  type ProductUnitPrice,
  type ScalarValueType,
} from "@/features/system-config/system-config";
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

const PRODUCT_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseProductUnitPrices(raw: string): ProductUnitPrice[] | ActionState {
  if (!raw.trim()) return [];
  const rows: ProductUnitPrice[] = [];
  for (const line of raw.split(/\n+/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const [productId, amountRaw] = trimmed.split(/[\s,]+/);
    const amount = Number(amountRaw);
    if (!productId || !PRODUCT_ID.test(productId) || !Number.isFinite(amount) || amount < 0) {
      return { errorKey: "admin.productPricesInvalid" };
    }
    rows.push({ productId, amount });
  }
  return rows;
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
    const currency = text(formData, "currency") || "ETB";
    const cadence = text(formData, "billingCadence");
    if (!BILLING_CADENCES.includes(cadence as BillingCadence)) {
      return { errorKey: "admin.cadenceRequired" };
    }
    const amountRaw = text(formData, "amountPerActivatedStamp");
    const amountPerActivatedStamp = amountRaw === "" ? 0 : Number(amountRaw);
    if (!Number.isFinite(amountPerActivatedStamp) || amountPerActivatedStamp < 0) {
      return { errorKey: "admin.amountNonNegative" };
    }
    const prices = parseProductUnitPrices(text(formData, "productUnitPrices"));
    if (!Array.isArray(prices)) return prices;
    return {
      success: true,
      value: {
        approvalRequired: formData.get("approvalRequired") === "on",
        paymentRequired: formData.get("paymentRequired") === "on",
        paymentTimeoutHours,
        currency,
        maxIssueQuantity,
        billingMode: "POST_ACTIVATION",
        billingCadence: cadence,
        amountPerActivatedStamp,
        productUnitPrices: prices,
      },
    };
  }

  if (kind === "businessStampAccounting") {
    const cadence = text(formData, "cadence");
    if (!BILLING_CADENCES.includes(cadence as BillingCadence)) {
      return { errorKey: "admin.cadenceRequired" };
    }
    return {
      success: true,
      value: {
        cadence,
        varianceAlertEnabled: formData.get("varianceAlertEnabled") === "on",
      },
    };
  }

  if (kind === "opsDotcode") {
    const cap = positiveNumber(formData, "syncGenerateCap", "admin.syncCapRange");
    if (typeof cap !== "number") return cap;
    if (!Number.isInteger(cap) || cap > 5000) return { errorKey: "admin.syncCapRange" };
    return {
      success: true,
      value: {
        syncGenerateCap: cap,
        offlineQrVerify: formData.get("offlineQrVerify") === "on",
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
