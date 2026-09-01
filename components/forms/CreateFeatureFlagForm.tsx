import { upsertFeatureFlagAction } from "@/lib/actions/admin";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreateFeatureFlagForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm action={upsertFeatureFlagAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
      <Field label={t(locale, "admin.flagKey")}>
        <input className="field font-mono" name="key" required autoComplete="off" />
      </Field>
      <DropdownField
        label={t(locale, "common.status")}
        locale={locale}
        name="status"
        searchable={false}
        clearable={false}
        defaultValue="DISABLED"
        options={FEATURE_FLAG_STATUSES.map((status) => ({
          value: status,
          label: status,
        }))}
      />
      <Field label={t(locale, "admin.rollout")}>
        <input className="field" name="rolloutPercent" type="number" min={0} max={100} defaultValue={0} />
      </Field>
      <Field label={t(locale, "admin.environment")}>
        <input className="field" name="environment" defaultValue="default" autoComplete="off" />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t(locale, "admin.targeting")}>
          <textarea className="field font-mono" name="targetingRules" rows={4} />
        </Field>
      </div>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
