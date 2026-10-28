import { upsertFeatureFlagAction } from "@/lib/actions/admin";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import type { FeatureFlag } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { featureFlagTargetingDefaults } from "@/lib/feature-flag-form";
import { t, type Locale } from "@/lib/i18n";

export function CreateFeatureFlagForm({
  locale,
  flag,
}: {
  locale: Locale;
  flag?: FeatureFlag;
}) {
  const targeting = featureFlagTargetingDefaults(flag?.targetingRules ?? null);

  return (
    <MutationForm action={upsertFeatureFlagAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
      <Field label={t(locale, "admin.flagKey")}>
        <input
          className="field font-mono"
          name={flag ? undefined : "key"}
          defaultValue={flag?.key}
          readOnly={Boolean(flag)}
          required={!flag}
          autoComplete="off"
        />
        {flag ? <input type="hidden" name="key" value={flag.key} /> : null}
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        defaultValue={flag?.status ?? "DISABLED"}
        options={FEATURE_FLAG_STATUSES.map((status) => ({
          value: status,
          label: t(locale, `status.${status}`),
        }))}
      />
      <Field label={t(locale, "admin.rollout")}>
        <input
          className="field"
          name="rolloutPercent"
          type="number"
          min={0}
          max={100}
          defaultValue={flag?.rolloutPercent ?? 0}
        />
      </Field>
      <Field label={t(locale, "admin.environment")}>
        <input
          className="field"
          name="environment"
          defaultValue={flag?.environment ?? "default"}
          autoComplete="off"
        />
      </Field>
      <Field label={t(locale, "admin.targetOrganizationId")}>
        <input
          className="field font-mono"
          name="targetOrganizationId"
          defaultValue={targeting.organizationId}
          autoComplete="off"
          placeholder={t(locale, "common.optional")}
        />
      </Field>
      <Field label={t(locale, "admin.targetRegionId")}>
        <input
          className="field font-mono"
          name="targetRegionId"
          defaultValue={targeting.regionId}
          autoComplete="off"
          placeholder={t(locale, "common.optional")}
        />
      </Field>
      <p className="text-sm text-ink-soft sm:col-span-2">{t(locale, "admin.targetingHint")}</p>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
