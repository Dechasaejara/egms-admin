import { updateVerificationRiskConfigAction } from "@/lib/actions/verification-admin";
import type { VerificationRiskConfig } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

export function VerificationRiskConfigForm({
  locale,
  config,
}: {
  locale: Locale;
  config: VerificationRiskConfig;
}) {
  return (
    <MutationForm
      action={updateVerificationRiskConfigAction}
      locale={locale}
      className="page-form-grid max-w-3xl"
      successMessage={t(locale, "verification.riskSaved")}
    >
      <Field label={t(locale, "verification.scanCount")}>
        <input
          className="field"
          name="scanCountThreshold"
          type="number"
          min={1}
          step={1}
          defaultValue={config.scanCountThreshold}
          required
        />
      </Field>
      <Field label={t(locale, "verification.scanWindow")}>
        <input
          className="field"
          name="scanCountWindowMinutes"
          type="number"
          min={1}
          step={1}
          defaultValue={config.scanCountWindowMinutes}
          required
        />
      </Field>
      <Field label={t(locale, "verification.distance")}>
        <input
          className="field"
          name="distanceThresholdKm"
          type="number"
          min={0}
          step={0.1}
          defaultValue={config.distanceThresholdKm}
          required
        />
      </Field>
      <Field label={t(locale, "verification.travelWindow")}>
        <input
          className="field"
          name="travelWindowMinutes"
          type="number"
          min={1}
          step={1}
          defaultValue={config.travelWindowMinutes}
          required
        />
      </Field>
      <Field label={t(locale, "verification.maxSpeed")}>
        <input
          className="field"
          name="maxTravelSpeedKmh"
          type="number"
          min={0}
          step={1}
          defaultValue={config.maxTravelSpeedKmh}
          required
        />
      </Field>
      <DropdownField
        label={t(locale, "verification.severity")}
        locale={locale}
        name="severity"
        required
        searchable={false}
        clearable={false}
        defaultValue={config.severity}
        options={SEVERITIES.map((severity) => ({
          value: severity,
          label: severity,
        }))}
      />
      <p className="page-form-grid-span-2 text-sm text-ink-soft">
        {t(locale, "verification.riskConfirmHint")}
      </p>
      <SubmitButton locale={locale} className="page-form-grid-span-2 w-full sm:w-fit">
        {t(locale, "common.save")}
      </SubmitButton>
    </MutationForm>
  );
}
