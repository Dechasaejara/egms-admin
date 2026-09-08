import { upsertConfigAction } from "@/lib/actions/admin";
import { SystemConfigValueFields } from "@/components/forms/SystemConfigValueFields";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreateSystemConfigForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm
      action={upsertConfigAction}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
      validateKey="systemConfig"
    >
      <input type="hidden" name="_modal" value="1" />
      <SystemConfigValueFields locale={locale} modal />
      <Field label={t(locale, "admin.environment")}>
        <input className="field" name="environment" defaultValue="default" autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.notes")}>
        <input className="field" name="description" autoComplete="off" />
      </Field>
      <label className="flex min-h-[var(--touch)] items-center gap-3 sm:col-span-2">
        <input type="checkbox" name="isSensitive" />
        <span>{t(locale, "admin.sensitive")}</span>
      </label>
      <div className="col-span-full flex justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
