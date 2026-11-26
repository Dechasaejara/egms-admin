import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listAdminPermissions } from "@/lib/api/admin";
import { CreatePermissionForm } from "@/components/forms/CreatePermissionForm";
import { ButtonLink } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

export default async function PermissionsPage() {
  const [{ locale }, { allowed }] = await Promise.all([
    loadPageBootstrap(),
    requireAdminPage(),
  ]);
  if (!allowed) return <ForbiddenState locale={locale} />;

  const permissions = await query((token) => listAdminPermissions(token));
  if (!permissions.ok) {
    return <PageFailure locale={locale} error={permissions.error} />;
  }

  const rows = [...permissions.data].sort((a, b) => a.code.localeCompare(b.code));

  return (
    <>
      <PageHeader
        title={t(locale, "admin.permissionsTitle")}
        description={t(locale, "admin.permissionsBody")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: rows.length })}
          </span>
        }
        actions={
          <ButtonLink href="/roles" variant="ghost" size="sm">
            {t(locale, "admin.rolesTitle")}
          </ButtonLink>
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          caption={t(locale, "admin.permissionsTitle")}
          create={{
            label: t(locale, "admin.newPermission"),
            title: t(locale, "admin.newPermission"),
            description: t(locale, "admin.permissionsBody"),
            form: <CreatePermissionForm locale={locale} />,
          }}
          rowIds={rows.map((permission) => permission.id)}
          searchValues={rows.map((permission) =>
            [
              permission.code,
              permission.name,
              permission.description,
              permission.resource,
              permission.action,
            ]
              .filter(Boolean)
              .join(" "),
          )}
          sortValues={rows.map((permission) => ({
            code: permission.code,
            allows: permission.description?.trim() || permission.name,
            resource: permission.resource ?? "",
            action: permission.action ?? "",
          }))}
          columns={[
            { id: "code", label: t(locale, "common.code") },
            {
              id: "allows",
              label: t(locale, "admin.permissionAllows"),
              filterable: true,
            },
            {
              id: "resource",
              label: t(locale, "admin.resource"),
              filterable: true,
              filter: "select",
            },
            {
              id: "action",
              label: t(locale, "admin.actionName"),
              filterable: true,
              filter: "select",
            },
          ]}
          empty={t(locale, "admin.emptyPermissions")}
          rows={rows.map((permission) => [
            <span key={`${permission.id}-c`} className="font-mono font-medium">
              {permission.code}
            </span>,
            <span key={`${permission.id}-a`} className="access-perm-grid-allows">
              {permission.description?.trim() || permission.name}
            </span>,
            permission.resource ?? "—",
            permission.action ?? "—",
          ])}
        />
      </PageListShell>
    </>
  );
}
