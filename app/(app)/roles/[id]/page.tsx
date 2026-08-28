import { deleteRoleAction, updateRoleAction } from "@/lib/actions/admin";
import { getAdminRole, listAdminPermissions } from "@/lib/api/admin";
import { Field } from "@/components/ui/Bilingual";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const [role, permissions] = await Promise.all([
    queryRecord((token) => getAdminRole(token, id)),
    query((token) => listAdminPermissions(token)),
  ]);
  if (!role.ok) {
    return <PageFailure locale={locale} error={role.error} />;
  }

  const selected = new Set([
    ...(role.data.permissionIds ?? []),
    ...(role.data.permissions ?? []).map((permission) => permission.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        title={role.data.name}
        description={role.data.description}
        status={role.data.status}
        meta={<span className="font-mono">{role.data.code}</span>}
      />
      {role.data.isSystem ? (
        <p className="text-sm text-ink-soft">{t(locale, "admin.systemRole")}</p>
      ) : null}
      <MutationForm
        action={updateRoleAction.bind(null, id)}
        locale={locale}
        className="card space-y-4 p-5 sm:p-6"
      >
        <Field label={t(locale, "common.name")}>
          <input className="field" name="name" defaultValue={role.data.name} required />
        </Field>
        <Field label={t(locale, "common.notes")}>
          <textarea className="field" name="description" rows={3} defaultValue={role.data.description} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="label">{t(locale, "admin.permissions")}</legend>
          {permissions.ok ? (
            permissions.data.map((permission) => (
              <label
                key={permission.id}
                className="flex min-h-[var(--touch)] items-start gap-3 border-b border-hairline py-2 last:border-0"
              >
                <input
                  type="checkbox"
                  name="permissionIds"
                  value={permission.id}
                  defaultChecked={selected.has(permission.id)}
                  className="mt-3"
                />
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
        <SubmitButton locale={locale}>{t(locale, "common.save")}</SubmitButton>
      </MutationForm>
      {role.data.isSystem ? (
        <p className="text-sm text-ink-soft">{t(locale, "admin.assignedHint")}</p>
      ) : (
        <section className="card space-y-3 p-5">
          <p className="text-sm text-ink-soft">{t(locale, "admin.assignedHint")}</p>
          <ConfirmForm locale={locale} action={deleteRoleAction.bind(null, id)}>
            <button type="submit" className="btn btn-danger">
              {t(locale, "admin.inactivate")}
            </button>
          </ConfirmForm>
        </section>
      )}
    </div>
  );
}
