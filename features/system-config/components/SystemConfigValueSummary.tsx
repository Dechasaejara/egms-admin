import {
  businessComplianceFromValue,
  businessLicensingFromValue,
  businessStampAccountingFromValue,
  businessStampOrderFromValue,
  formatConfigValue,
  formatProductUnitPrices,
  inferScalarValueType,
  isConfigRedacted,
  maintenanceFromValue,
  opsDotcodeFromValue,
  retentionDaysFromValue,
  scalarDisplayValue,
  systemConfigValueKind,
} from "@/features/system-config/system-config";
import {
  DetailField,
  DetailFieldGrid,
} from "@/components/ui/DetailLayout";
import type { SystemConfig } from "@/lib/api/types";
import { localizedLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function SystemConfigValueSummary({
  locale,
  config,
}: {
  locale: Locale;
  config: SystemConfig;
}) {
  if (isConfigRedacted(config)) {
    return (
      <DetailField
        label={t(locale, "admin.configValue")}
        value={t(locale, "admin.redacted")}
      />
    );
  }

  const kind = systemConfigValueKind(config.key);
  const value = config.value;

  if (kind === "maintenance") {
    const maintenance = maintenanceFromValue(value);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "admin.maintenanceEnabledLabel")}
          value={maintenance.enabled ? t(locale, "admin.enabled") : "—"}
        />
        <DetailField
          label={t(locale, "common.description")}
          value={localizedLabel(locale, maintenance.messageEn, maintenance.messageAm)}
        />
      </DetailFieldGrid>
    );
  }

  if (kind === "retentionDays") {
    return (
      <DetailField
        label={t(locale, "admin.retentionDaysLabel")}
        value={t(locale, "admin.retentionDaysValue", {
          days: String(retentionDaysFromValue(value)),
        })}
      />
    );
  }

  if (kind === "businessStampOrder") {
    const business = businessStampOrderFromValue(value);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "admin.approvalRequired")}
          value={business.approvalRequired ? t(locale, "admin.enabled") : "—"}
        />
        <DetailField
          label={t(locale, "admin.paymentRequired")}
          value={business.paymentRequired ? t(locale, "admin.enabled") : "—"}
        />
        <DetailField
          label={t(locale, "admin.paymentTimeoutHours")}
          value={String(business.paymentTimeoutHours ?? 0)}
        />
        <DetailField label={t(locale, "admin.currency")} value={business.currency ?? "ETB"} />
        <DetailField
          label={t(locale, "admin.maxIssueQuantity")}
          value={
            business.maxIssueQuantity === "max" || business.maxIssueQuantity == null
              ? t(locale, "admin.maxIssueQuantityMax")
              : String(business.maxIssueQuantity)
          }
        />
        <DetailField
          label={t(locale, "admin.billingCadence")}
          value={t(locale, `ops.cadence.${business.billingCadence ?? "MONTHLY"}`)}
        />
        <DetailField
          label={t(locale, "admin.unitPriceDefault")}
          value={String(business.amountPerActivatedStamp ?? 0)}
        />
        <DetailField
          label={t(locale, "admin.productPrices")}
          value={formatProductUnitPrices(business.productUnitPrices) || "—"}
          mono
        />
        <DetailField
          label={t(locale, "uid.autoGenerateEnable")}
          value={business.autoGenerateEnabled ? t(locale, "admin.enabled") : "—"}
        />
        <DetailField
          label={t(locale, "uid.autoGeneratePolicy")}
          value={
            business.autoGenerateSerializationRuleId
              ? business.autoGenerateSerializationRuleId.slice(0, 8)
              : "—"
          }
          mono
        />
      </DetailFieldGrid>
    );
  }

  if (kind === "businessStampAccounting") {
    const accounting = businessStampAccountingFromValue(value);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "admin.billingCadence")}
          value={t(locale, `ops.cadence.${accounting.cadence ?? "MONTHLY"}`)}
        />
        <DetailField
          label={t(locale, "admin.varianceAlertEnabled")}
          value={accounting.varianceAlertEnabled ? t(locale, "admin.enabled") : "—"}
        />
      </DetailFieldGrid>
    );
  }

  if (kind === "opsDotcode") {
    const dotcode = opsDotcodeFromValue(value);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "admin.syncGenerateCap")}
          value={String(dotcode.syncGenerateCap ?? 500)}
        />
        <DetailField
          label={t(locale, "admin.offlineQrVerify")}
          value={
            dotcode.offlineQrVerify
              ? t(locale, "admin.offlineQrVerifyOnShort")
              : t(locale, "admin.offlineQrVerifyOffShort")
          }
        />
      </DetailFieldGrid>
    );
  }

  if (kind === "businessLicensing") {
    const business = businessLicensingFromValue(value);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "admin.defaultTermYears")}
          value={String(business.defaultTermYears ?? 0)}
        />
        <DetailField
          label={t(locale, "admin.expiryWarningDays")}
          value={String(business.expiryWarningDays ?? 0)}
        />
        <DetailField
          label={t(locale, "admin.autoApprovalEnabled")}
          value={business.autoApprovalEnabled ? t(locale, "admin.enabled") : "—"}
        />
        <DetailField
          label={t(locale, "admin.expireJobEnabled")}
          value={business.expireJobEnabled ? t(locale, "admin.enabled") : "—"}
        />
      </DetailFieldGrid>
    );
  }

  if (kind === "businessCompliance") {
    const business = businessComplianceFromValue(value);
    return (
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "admin.autoAlertEnabled")}
          value={business.autoAlertEnabled ? t(locale, "admin.enabled") : "—"}
        />
        <DetailField
          label={t(locale, "admin.verificationRiskEnabled")}
          value={business.verificationRiskEnabled ? t(locale, "admin.enabled") : "—"}
        />
      </DetailFieldGrid>
    );
  }

  const scalarType = inferScalarValueType(value);
  return (
    <DetailField
      label={t(locale, "admin.configValue")}
      value={scalarDisplayValue(value, scalarType) || formatConfigValue(config, locale)}
      mono
    />
  );
}
