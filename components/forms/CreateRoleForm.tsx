import { createRoleAction } from "@/lib/actions/admin";
import type { AdminPermission } from "@/lib/api/types";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export function CreateRoleForm({
  locale,
  permissions,
  permissionsError,
}: {
  locale: Locale;
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
}) {
  return (
    <MutationForm
      action={createRoleAction}
      locale={locale}
      className="grid gap-4"
      validateKey="role"
    >
      <input type="hidden" name="_modal" value="1" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t(locale, "common.code")}>
          <input className="field font-mono" name="code" required autoComplete="off" />
        </Field>
        <Field label={t(locale, "common.name")}>
          <input className="field" name="name" required autoComplete="off" />
        </Field>
      </div>
      <Field label={t(locale, "common.notes")}>
        <textarea className="field" name="description" rows={3} />
      </Field>
      <fieldset className="space-y-2">
        <legend className="label">{t(locale, "admin.permissions")}</legend>
        {permissions ? (
          <div className="max-h-60 overflow-y-auto rounded-[var(--radius)] border border-hairline">
            {permissions.map((permission) => (
              <label
                key={permission.id}
                className="flex min-h-[var(--touch)] items-start gap-3 border-b border-hairline px-3 py-2 last:border-0"
              >
                <input
                  type="checkbox"
                  name="permissionIds"
                  value={permission.id}
                  className="mt-3"
                />
                <span>
                  <span className="font-mono text-sm">{permission.code}</span>
                  <span className="block text-xs text-muted">{permission.name}</span>
                </span>
              </label>
            ))}
          </div>
        ) : permissionsError ? (
          <SectionFailure locale={locale} error={permissionsError} />
        ) : null}
      </fieldset>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
      </div>
    </MutationForm>
  );
}
