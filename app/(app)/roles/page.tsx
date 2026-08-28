import { createPermissionAction } from "@/lib/actions/admin";
import { listAdminPermissions, listAdminRoles } from "@/lib/api/admin";
import { Field } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function RolesPage() {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [roles, permissions] = await Promise.all([
    query((token) => listAdminRoles(token)),
    query((token) => listAdminPermissions(token)),
  ]);
  if (!roles.ok) {
    return <PageFailure locale={locale} error={roles.error} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t(locale, "admin.rolesTitle")}
        description={t(locale, "admin.rolesBody")}
        newButton={{ href: "/roles/new", label: t(locale, "admin.newRole") }}
      />
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        rowIds={roles.data.map((role) => role.id)}
        viewHref="/roles/{id}"
        editHref="/roles/{id}"
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "common.status"),
          t(locale, "admin.systemRole"),
        ]}
        empty={t(locale, "admin.emptyRoles")}
        rows={roles.data.map((role) => [
          <span key={`${role.id}-c`} className="font-mono font-medium">
            {role.code}
          </span>,
          role.name,
          <StatusBadge key={`${role.id}-s`} status={role.status} locale={locale} />,
          role.isSystem ? t(locale, "admin.systemRole") : "—",
        ])}
      />
      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="font-semibold">{t(locale, "admin.newPermission")}</h2>
        {permissions.ok ? (
          <p className="text-sm text-ink-soft">
            {t(locale, "admin.permissions")} · {permissions.data.length}
          </p>
        ) : (
          <SectionFailure locale={locale} error={permissions.error} />
        )}
        <MutationForm
          action={createPermissionAction}
          locale={locale}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Field label={t(locale, "common.code")}>
            <input className="field font-mono" name="code" required />
          </Field>
          <Field label={t(locale, "common.name")}>
            <input className="field" name="name" required />
          </Field>
          <Field label={t(locale, "admin.resource")}>
            <input className="field" name="resource" required />
          </Field>
          <Field label={t(locale, "admin.actionName")}>
            <input className="field" name="action" required />
          </Field>
          <Field label={t(locale, "common.notes")}>
            <input className="field" name="description" />
          </Field>
          <label className="flex min-h-[var(--touch)] items-center gap-3">
            <input type="checkbox" name="isSensitive" />
            <span>{t(locale, "admin.sensitive")}</span>
          </label>
          <SubmitButton locale={locale}>{t(locale, "common.create")}</SubmitButton>
        </MutationForm>
      </section>
    </div>
  );
}
