import { createPermissionAction } from "@/lib/actions/admin";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function CreatePermissionForm({ locale }: { locale: Locale }) {
  return (
    <MutationForm
      action={createPermissionAction}
      locale={locale}
      className="grid gap-4 sm:grid-cols-2"
      validateKey="permission"
    >
      <input type="hidden" name="_modal" value="1" />
      <Field label={t(locale, "common.code")}>
        <input className="field font-mono" name="code" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "common.name")}>
        <input className="field" name="name" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "admin.resource")}>
        <input className="field" name="resource" required autoComplete="off" />
      </Field>
      <Field label={t(locale, "admin.actionName")}>
        <input className="field" name="action" required autoComplete="off" />
      </Field>
      <div className="sm:col-span-2">
        <Field label={t(locale, "common.notes")}>
          <input className="field" name="description" autoComplete="off" />
        </Field>
      </div>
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
