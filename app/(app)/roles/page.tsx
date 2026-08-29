import { listAdminPermissions, listAdminRoles } from "@/lib/api/admin";
import { CreatePermissionForm } from "@/components/forms/CreatePermissionForm";
import { CreateRoleForm } from "@/components/forms/CreateRoleForm";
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
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        caption={t(locale, "admin.rolesTitle")}
        create={{
          label: t(locale, "admin.newRole"),
          title: t(locale, "admin.newRole"),
          description: t(locale, "admin.rolesBody"),
          form: (
            <CreateRoleForm
              locale={locale}
              permissions={permissions.data}
            />
          ),
        }}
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
      <DataGrid
        locale={locale}
        features={{ filters: true }}
        caption={t(locale, "admin.permissions")}
        create={{
          label: t(locale, "admin.newPermission"),
          title: t(locale, "admin.newPermission"),
          description: t(locale, "admin.rolesBody"),
          form: <CreatePermissionForm locale={locale} />,
        }}
        rowIds={permissions.data.map((permission) => permission.id)}
        columns={[
          t(locale, "common.code"),
          t(locale, "common.name"),
          t(locale, "admin.resource"),
          t(locale, "admin.actionName"),
          t(locale, "admin.sensitive"),
        ]}
        empty={t(locale, "admin.emptyPermissions")}
        rows={permissions.data.map((permission) => [
          <span key={permission.id} className="font-mono font-medium">
            {permission.code}
          </span>,
          permission.name,
          permission.resource ?? "—",
          permission.action ?? "—",
          permission.isSensitive ? t(locale, "common.confirm") : "—",
        ])}
      />
    </>
  );

}
