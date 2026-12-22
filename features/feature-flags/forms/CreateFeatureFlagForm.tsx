import { upsertFeatureFlagAction } from "@/lib/actions/admin";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import type { FeatureFlag } from "@/lib/api/types";
import { DropdownField } from "@/components/ui/Dropdown";
import {
  FormGrid,
  FormGridItem,
  FormGridRow,
  MODAL_FORM_GRID_CLASS,
} from "@/components/ui/FormGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { TextField } from "@/components/ui/TextField";
import { featureFlagTargetingDefaults } from "@/features/feature-flags/feature-flag-form";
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
    <MutationForm action={upsertFeatureFlagAction} locale={locale}>
      <FormGrid className={MODAL_FORM_GRID_CLASS}>
        <FormGridItem span={6}>
          {flag ? <input type="hidden" name="key" value={flag.key} /> : null}
          <TextField
            label={t(locale, "admin.flagKey")}
            name={flag ? undefined : "key"}
            defaultValue={flag?.key}
            readOnly={Boolean(flag)}
            required={!flag}
            autoComplete="off"
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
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
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.rollout")}
            name="rolloutPercent"
            type="number"
            min={0}
            max={100}
            defaultValue={flag?.rolloutPercent ?? 0}
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.environment")}
            name="environment"
            defaultValue={flag?.environment ?? "default"}
            autoComplete="off"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.targetOrganizationId")}
            name="targetOrganizationId"
            defaultValue={targeting.organizationId}
            autoComplete="off"
            placeholder={t(locale, "common.optional")}
            className="font-mono"
          />
        </FormGridItem>
        <FormGridItem span={6}>
          <TextField
            label={t(locale, "admin.targetRegionId")}
            name="targetRegionId"
            defaultValue={targeting.regionId}
            autoComplete="off"
            placeholder={t(locale, "common.optional")}
            className="font-mono"
          />
        </FormGridItem>
        <FormGridRow>
          <p className="text-sm text-ink-soft">{t(locale, "admin.targetingHint")}</p>
        </FormGridRow>
        <FormGridRow className="flex justify-end">
          <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
        </FormGridRow>
      </FormGrid>
    </MutationForm>
  );
}
