"use client";

import { useMemo, useState } from "react";
import { BilingualField, Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import type { SystemConfig } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import {
  businessComplianceFromValue,
  businessLicensingFromValue,
  businessStampAccountingFromValue,
  businessStampOrderFromValue,
  BILLING_CADENCES,
  formatProductUnitPrices,
  maintenanceFromValue,
  opsDotcodeFromValue,
  retentionDaysFromValue,
  systemConfigValueKind,
  type ScalarValueType,
} from "@/lib/system-config";
import { defaultScalarValueType } from "@/lib/validation/system-config";

const SCALAR_TYPES: ScalarValueType[] = ["string", "number", "boolean"];

function ScalarValueFields({
  locale,
  valueType,
  value,
  span2,
}: {
  locale: Locale;
  valueType: ScalarValueType;
  value: unknown;
  span2: string;
}) {
  if (valueType === "boolean") {
    return (
      <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
        <input
          type="checkbox"
          name="valueBoolean"
          defaultChecked={Boolean(value)}
        />
        <span>{t(locale, "admin.enabled")}</span>
      </label>
    );
  }

  if (valueType === "number") {
    return (
      <Field label={t(locale, "admin.configValue")}>
        <input
          className="field"
          name="valueNumber"
          type="number"
          step="any"
          defaultValue={
            typeof value === "number" ? value : value === undefined ? "" : String(value)
          }
          required
        />
      </Field>
    );
  }

  return (
    <div className={span2}>
      <Field label={t(locale, "admin.configValue")}>
        <input
          className="field"
          name="valueText"
          defaultValue={value === undefined || value === null ? "" : String(value)}
          required
        />
      </Field>
    </div>
  );
}

export function SystemConfigValueFields({
  locale,
  configKey,
  config,
  keyReadOnly = false,
  modal = false,
}: {
  locale: Locale;
  configKey?: string;
  config?: SystemConfig;
  keyReadOnly?: boolean;
  modal?: boolean;
}) {
  const [key, setKey] = useState(configKey ?? config?.key ?? "");
  const span2 = modal ? "sm:col-span-2" : "page-form-grid-span-2";
  const kind = systemConfigValueKind(key);
  const value = config?.value;
  const scalarType = useMemo(
    () => defaultScalarValueType(value),
    [value],
  );
  const [valueType, setValueType] = useState<ScalarValueType>(scalarType);

  if (keyReadOnly && config) {
    return (
      <>
        {kind === "maintenance" ? (
          <>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="valueEnabled"
                defaultChecked={maintenanceFromValue(value).enabled}
              />
              <span>{t(locale, "admin.maintenanceEnabledLabel")}</span>
            </label>
            <div className={span2}>
              <BilingualField
                locale={locale}
                enName="valueMessageEn"
                amName="valueMessageAm"
                enDefault={maintenanceFromValue(value).messageEn}
                amDefault={maintenanceFromValue(value).messageAm}
              />
            </div>
          </>
        ) : null}
        {kind === "retentionDays" ? (
          <Field label={t(locale, "admin.retentionDaysLabel")}>
            <input
              className="field"
              name="valueDays"
              type="number"
              min={1}
              defaultValue={retentionDaysFromValue(value) || ""}
              required
            />
          </Field>
        ) : null}
        {kind === "businessStampOrder" ? (
          <>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="approvalRequired"
                defaultChecked={businessStampOrderFromValue(value).approvalRequired}
              />
              <span>{t(locale, "admin.approvalRequired")}</span>
            </label>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="paymentRequired"
                defaultChecked={businessStampOrderFromValue(value).paymentRequired}
              />
              <span>{t(locale, "admin.paymentRequired")}</span>
            </label>
            <Field label={t(locale, "admin.paymentTimeoutHours")}>
              <input
                className="field"
                name="paymentTimeoutHours"
                type="number"
                min={1}
                defaultValue={businessStampOrderFromValue(value).paymentTimeoutHours || ""}
                required
              />
            </Field>
            <Field label={t(locale, "admin.currency")}>
              <input
                className="field"
                name="currency"
                defaultValue={businessStampOrderFromValue(value).currency ?? "ETB"}
                required
              />
            </Field>
            <fieldset className={`space-y-2 ${span2}`}>
              <legend className="label">{t(locale, "admin.maxIssueQuantity")}</legend>
              <label className="flex min-h-[var(--touch)] items-center gap-3">
                <input
                  type="radio"
                  name="maxIssueQuantityMode"
                  value="max"
                  defaultChecked={
                    businessStampOrderFromValue(value).maxIssueQuantity === "max" ||
                    businessStampOrderFromValue(value).maxIssueQuantity == null
                  }
                />
                <span>{t(locale, "admin.maxIssueQuantityMax")}</span>
              </label>
              <label className="flex min-h-[var(--touch)] items-center gap-3">
                <input
                  type="radio"
                  name="maxIssueQuantityMode"
                  value="number"
                  defaultChecked={
                    typeof businessStampOrderFromValue(value).maxIssueQuantity === "number"
                  }
                />
                <span>{t(locale, "admin.maxIssueQuantityNumber")}</span>
              </label>
              <Field label={t(locale, "admin.maxIssueQuantity")}>
                <input
                  className="field"
                  name="maxIssueQuantity"
                  type="number"
                  min={1}
                  step={1}
                  defaultValue={
                    typeof businessStampOrderFromValue(value).maxIssueQuantity === "number"
                      ? businessStampOrderFromValue(value).maxIssueQuantity
                      : ""
                  }
                />
              </Field>
              <p className="text-xs text-ink-soft">{t(locale, "admin.maxIssueQuantityHint")}</p>
            </fieldset>
            <Field label={t(locale, "admin.billingMode")}>
              <input className="field" name="billingMode" value="POST_ACTIVATION" readOnly />
            </Field>
            <Field label={t(locale, "admin.billingCadence")}>
              <select
                className="field"
                name="billingCadence"
                defaultValue={businessStampOrderFromValue(value).billingCadence ?? "MONTHLY"}
              >
                {BILLING_CADENCES.map((cadence) => (
                  <option key={cadence} value={cadence}>
                    {t(locale, `ops.cadence.${cadence}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t(locale, "admin.unitPriceDefault")}>
              <input
                className="field"
                name="amountPerActivatedStamp"
                type="number"
                min={0}
                step="any"
                defaultValue={businessStampOrderFromValue(value).amountPerActivatedStamp ?? 0}
              />
            </Field>
            <div className={span2}>
              <Field label={t(locale, "admin.productPrices")}>
                <textarea
                  className="field min-h-24 font-mono"
                  name="productUnitPrices"
                  defaultValue={formatProductUnitPrices(
                    businessStampOrderFromValue(value).productUnitPrices,
                  )}
                />
              </Field>
              <p className="text-xs text-ink-soft">{t(locale, "admin.productPricesHint")}</p>
              <p className="text-xs text-ink-soft">{t(locale, "admin.paymentRequiredHint")}</p>
            </div>
          </>
        ) : null}
        {kind === "businessLicensing" ? (
          <>
            <Field label={t(locale, "admin.defaultTermYears")}>
              <input
                className="field"
                name="defaultTermYears"
                type="number"
                min={1}
                defaultValue={businessLicensingFromValue(value).defaultTermYears || ""}
                required
              />
            </Field>
            <Field label={t(locale, "admin.expiryWarningDays")}>
              <input
                className="field"
                name="expiryWarningDays"
                type="number"
                min={1}
                defaultValue={businessLicensingFromValue(value).expiryWarningDays || ""}
                required
              />
            </Field>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="autoApprovalEnabled"
                defaultChecked={businessLicensingFromValue(value).autoApprovalEnabled}
              />
              <span>{t(locale, "admin.autoApprovalEnabled")}</span>
            </label>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="expireJobEnabled"
                defaultChecked={businessLicensingFromValue(value).expireJobEnabled}
              />
              <span>{t(locale, "admin.expireJobEnabled")}</span>
            </label>
          </>
        ) : null}
        {kind === "businessCompliance" ? (
          <>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="autoAlertEnabled"
                defaultChecked={businessComplianceFromValue(value).autoAlertEnabled}
              />
              <span>{t(locale, "admin.autoAlertEnabled")}</span>
            </label>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="verificationRiskEnabled"
                defaultChecked={businessComplianceFromValue(value).verificationRiskEnabled}
              />
              <span>{t(locale, "admin.verificationRiskEnabled")}</span>
            </label>
          </>
        ) : null}
        {kind === "businessStampAccounting" ? (
          <>
            <Field label={t(locale, "admin.billingCadence")}>
              <select
                className="field"
                name="cadence"
                defaultValue={businessStampAccountingFromValue(value).cadence ?? "MONTHLY"}
              >
                {BILLING_CADENCES.map((cadence) => (
                  <option key={cadence} value={cadence}>
                    {t(locale, `ops.cadence.${cadence}`)}
                  </option>
                ))}
              </select>
            </Field>
            <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
              <input
                type="checkbox"
                name="varianceAlertEnabled"
                defaultChecked={businessStampAccountingFromValue(value).varianceAlertEnabled}
              />
              <span>{t(locale, "admin.varianceAlertEnabled")}</span>
            </label>
          </>
        ) : null}
        {kind === "opsDotcode" ? (
          <Field label={t(locale, "admin.syncGenerateCap")}>
            <input
              className="field"
              name="syncGenerateCap"
              type="number"
              min={1}
              max={5000}
              step={1}
              defaultValue={opsDotcodeFromValue(value).syncGenerateCap ?? 500}
              required
            />
          </Field>
        ) : null}
        {kind === "scalar" ? (
          <>
            <input type="hidden" name="valueType" value={valueType} />
            <ScalarValueFields
              locale={locale}
              valueType={valueType}
              value={value}
              span2={span2}
            />
          </>
        ) : null}
      </>
    );
  }

  return (
    <>
      <Field label={t(locale, "admin.configKey")}>
        <input
          className="field font-mono"
          name="key"
          value={key}
          onChange={(event) => setKey(event.target.value.trim())}
          required
          autoComplete="off"
          list="system-config-keys"
        />
        <datalist id="system-config-keys">
          <option value="maintenance.mode" />
          <option value="retention.auditDays" />
          <option value="retention.verificationDays" />
          <option value="business.stampOrder" />
          <option value="business.licensing" />
          <option value="business.compliance" />
          <option value="business.stampAccounting" />
          <option value="ops.dotcode" />
          <option value="retention.notificationDays" />
        </datalist>
      </Field>
      {kind === "maintenance" ? (
        <>
          <label className={`flex min-h-[var(--touch)] items-center gap-3 ${span2}`}>
            <input type="checkbox" name="valueEnabled" />
            <span>{t(locale, "admin.maintenanceEnabledLabel")}</span>
          </label>
          <div className={span2}>
            <BilingualField
              locale={locale}
              enName="valueMessageEn"
              amName="valueMessageAm"
            />
          </div>
        </>
      ) : null}
      {kind === "retentionDays" ? (
        <Field label={t(locale, "admin.retentionDaysLabel")}>
          <input
            className="field"
            name="valueDays"
            type="number"
            min={1}
            defaultValue={1}
            required
          />
        </Field>
      ) : null}
      {kind === "businessStampAccounting" ? (
        <Field label={t(locale, "admin.billingCadence")}>
          <select className="field" name="cadence" defaultValue="MONTHLY">
            {BILLING_CADENCES.map((cadence) => (
              <option key={cadence} value={cadence}>
                {t(locale, `ops.cadence.${cadence}`)}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      {kind === "opsDotcode" ? (
        <Field label={t(locale, "admin.syncGenerateCap")}>
          <input
            className="field"
            name="syncGenerateCap"
            type="number"
            min={1}
            max={5000}
            step={1}
            defaultValue={500}
            required
          />
        </Field>
      ) : null}
      {kind === "scalar" ? (
        <>
          <DropdownField
            label={t(locale, "admin.valueTypeLabel")}
            locale={locale}
            name="valueType"
            value={valueType}
            onValueChange={(next) => {
              if (next === "string" || next === "number" || next === "boolean") {
                setValueType(next);
              }
            }}
            options={SCALAR_TYPES.map((type) => ({
              value: type,
              label: t(locale, `admin.valueType.${type}`),
            }))}
          />
          <ScalarValueFields
            locale={locale}
            valueType={valueType}
            value={undefined}
            span2={span2}
          />
        </>
      ) : null}
    </>
  );
}
