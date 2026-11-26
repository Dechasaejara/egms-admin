import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminPermissions, listAdminRoles } from "@/lib/api/admin";
import { CreateRoleForm } from "@/components/forms/CreateRoleForm";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function RolesPage() {
  const { locale } = await loadPageBootstrap();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  // OpenAPI: GET /admin/roles and /admin/permissions have no query params.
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

  const rows = roles.data;

  return (
    <>
      <PageHeader
        title={t(locale, "admin.rolesTitle")}
        description={t(locale, "admin.rolesBody")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: rows.length })}
          </span>
        }
        actions={
          <ButtonLink href="/permissions" variant="ghost" size="sm">
            {t(locale, "admin.rolesOpenPermissions")}
          </ButtonLink>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          caption={t(locale, "admin.rolesTitle")}
          create={{
            label: t(locale, "admin.newRole"),
            title: t(locale, "admin.newRole"),
            description: t(locale, "admin.rolesBody"),
            form: (
              <CreateRoleForm locale={locale} permissions={permissions.data} />
            ),
          }}
          rowIds={rows.map((role) => role.id)}
          viewHref="/roles/{id}"
          searchValues={rows.map((role) =>
            [role.code, role.name, role.status, role.description].filter(Boolean).join(" "),
          )}
          sortValues={rows.map((role) => ({
            code: role.code,
            name: role.name,
            status: role.status ?? "",
            organizational: role.isOrganizational ? "1" : "0",
            system: role.isSystem ? "1" : "0",
          }))}
          columns={[
            { id: "code", label: t(locale, "common.code") },
            { id: "name", label: t(locale, "common.name") },
            {
              id: "status",
              label: t(locale, "common.status"),
              filterable: true,
              filter: "select",
            },
            {
              id: "organizational",
              label: t(locale, "admin.organizationalColumn"),
              filterable: true,
              filter: "select",
              filterOptions: [
                t(locale, "admin.organizationalYes"),
                t(locale, "admin.organizationalNo"),
              ],
            },
            {
              id: "system",
              label: t(locale, "admin.systemRole"),
              filterable: true,
              filter: "select",
            },
          ]}
          empty={t(locale, "admin.emptyRoles")}
          rows={rows.map((role) => [
            <span key={`${role.id}-c`} className="font-mono font-medium">
              {role.code}
            </span>,
            <span key={`${role.id}-n`} className="access-role-name">
              <span className="block font-medium">{role.name}</span>
              {role.description ? (
                <span className="block text-xs font-normal text-muted">
                  {role.description}
                </span>
              ) : null}
            </span>,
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
