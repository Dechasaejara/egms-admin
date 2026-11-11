import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminPermissions, listAdminRolesPage } from "@/lib/api/admin";
import { CreateRoleForm } from "@/components/forms/CreateRoleForm";
import { EditRoleForm } from "@/components/forms/EditRoleForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string }>;
}) {
  const [params, { locale }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
    const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const pagination = parseListPagination(params);
  const [roles, permissions] = await Promise.all([
    query((token) =>
      listAdminRolesPage(token, {
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    query((token) => listAdminPermissions(token)),
  ]);
  if (!roles.ok) {
    return <PageFailure locale={locale} error={roles.error} />;
  }
  if (!permissions.ok) {
    return <PageFailure locale={locale} error={permissions.error} />;
  }

  const rows = roles.data.data;
  const serverPagination = toServerPagination(roles.data.pageInfo, pagination.pageSize);

  return (
    <>
      <PageHeader
        title={t(locale, "admin.rolesTitle")}
        description={t(locale, "admin.rolesBody")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: serverPagination.totalItems })}
          </span>
        }
      />
      <PageListShell className="space-y-6">
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          caption={t(locale, "admin.rolesTitle")}
          serverPagination={serverPagination}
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
              rows.map((role) => [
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
          rowIds={rows.map((role) => role.id)}
          viewHref="/roles/{id}"
          searchValues={rows.map((role) =>
            [role.code, role.name, role.status, role.description].filter(Boolean).join(" "),
          )}
          columns={[
            t(locale, "common.code"),
            t(locale, "common.name"),
            t(locale, "common.status"),
            t(locale, "admin.organizationalColumn"),
            t(locale, "admin.systemRole"),
          ]}
          empty={t(locale, "admin.emptyRoles")}
          rows={rows.map((role) => [
            <span key={`${role.id}-c`} className="font-mono font-medium">
              {role.code}
            </span>,
            role.name,
            <StatusBadge key={`${role.id}-s`} status={role.status} locale={locale} />,
            role.isOrganizational
              ? t(locale, "admin.organizationalYes")
              : t(locale, "admin.organizationalNo"),
            role.isSystem ? t(locale, "admin.systemRole") : "—",
          ])}
        />
      </PageListShell>
    </>
  );
}
