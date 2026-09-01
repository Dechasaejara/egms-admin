import { listAdminPermissions, listAdminRoles } from "@/lib/api/admin";
import { CreatePermissionForm } from "@/components/forms/CreatePermissionForm";
import { CreateRoleForm } from "@/components/forms/CreateRoleForm";
import { EditRoleForm } from "@/components/forms/EditRoleForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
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
  if (!permissions.ok) {
    return <PageFailure locale={locale} error={permissions.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "admin.rolesTitle")}
        description={t(locale, "admin.rolesBody")}
        locale={locale}
      />
      <div className="detail-list-shell space-y-6">
        <DataGrid
          locale={locale}
          features={{ filters: true }}
          caption={t(locale, "admin.rolesTitle")}
          create={{
            label: t(locale, "admin.newRole"),
            title: t(locale, "admin.newRole"),
            description: t(locale, "admin.rolesBody"),
            form: (
              <CreateRoleForm locale={locale} permissions={permissions.data} />
            ),
          }}
          edit={{
            title: t(locale, "admin.editRoleTitle"),
            description: t(locale, "admin.editRoleBody"),
            forms: Object.fromEntries(
              roles.data.map((role) => [
                role.id,
                <EditRoleForm
                  key={role.id}
                  locale={locale}
                  role={role}
                  permissions={permissions.data}
                  modal
                />,
              ]),
            ),
          }}
          rowIds={roles.data.map((role) => role.id)}
          viewHref="/roles/{id}"
          searchValues={roles.data.map((role) =>
            [role.code, role.name, role.status, role.description].filter(Boolean).join(" "),
          )}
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
      </div>
    </>
  );
}
