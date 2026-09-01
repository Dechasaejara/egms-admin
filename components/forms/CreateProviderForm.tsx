import { upsertProviderAction } from "@/lib/actions/admin";
import { EXTERNAL_SYSTEM_TYPES } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { DropdownField } from "@/components/ui/Dropdown";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreateProviderForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm action={upsertProviderAction} locale={locale} className="grid gap-4 sm:grid-cols-2">
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" required autoComplete="off" />
      </Field>
      <DropdownField
        label={t(locale, "common.type")}
        locale={locale}
        name="type"
        required
        searchable={false}
        clearable={false}
        defaultValue={EXTERNAL_SYSTEM_TYPES[0]}
        options={EXTERNAL_SYSTEM_TYPES.map((type) => ({
          value: type,
          label: type,
        }))}
      />
      <Field label={t(locale, "admin.baseUrl")}>
        <input className="field" name="baseUrl" autoComplete="off" />
      </Field>
      <Field label={t(locale, "admin.timeout")}>
        <input className="field" name="timeoutMs" type="number" min={0} />
      </Field>
      <Field label={t(locale, "admin.retries")}>
        <input className="field" name="maxRetries" type="number" min={0} />
      </Field>
      <label className="flex min-h-[var(--touch)] items-center gap-3 sm:col-span-2">
        <input type="checkbox" name="enabled" defaultChecked />
        <span>{t(locale, "admin.enabled")}</span>
      </label>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
