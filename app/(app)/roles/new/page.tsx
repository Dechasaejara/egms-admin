import { createRoleAction } from "@/lib/actions/admin";
import { listAdminPermissions } from "@/lib/api/admin";
import { Field } from "@/components/ui/Bilingual";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, SectionFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function NewRolePage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const permissions = await query((token) => listAdminPermissions(token));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={t(locale, "admin.newRole")}
        description={t(locale, "admin.rolesBody")}
      />
      <MutationForm action={createRoleAction} locale={locale} className="card space-y-4 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <Field label={t(locale, "common.name")}>
            <input className="field" name="name" required />
          </Field>
        </div>
        <Field label={t(locale, "common.notes")}>
          <textarea className="field" name="description" rows={3} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="label">{t(locale, "admin.permissions")}</legend>
          {permissions.ok ? (
            permissions.data.map((permission) => (
              <label
                key={permission.id}
                className="flex min-h-[var(--touch)] items-start gap-3 border-b border-hairline py-2 last:border-0"
              >
                <input type="checkbox" name="permissionIds" value={permission.id} className="mt-3" />
                <span>
                  <span className="font-mono text-sm">{permission.code}</span>
                  <span className="block text-xs text-muted">{permission.name}</span>
                </span>
              </label>
            ))
          ) : (
            <SectionFailure locale={locale} error={permissions.error} />
          )}
        </fieldset>
        <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
      </MutationForm>
    </div>
  );
}
