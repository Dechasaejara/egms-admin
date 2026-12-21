import type { AdminPermission, AdminRole } from "@/lib/api/types";
import { PermissionsCatalogGrid } from "@/features/permissions/components/PermissionsCatalogGrid";
import { CreateRoleForm } from "@/features/roles/forms/CreateRoleForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageListTabNav } from "@/components/ui/PageListTabNav";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { QueryFailure } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";
import { LIST_GRID_FEATURES } from "@/lib/nested-grid";

export type AccessRolesTab = "roles" | "permissions";

export function parseAccessRolesTab(raw: string | undefined): AccessRolesTab {
  return raw === "permissions" ? "permissions" : "roles";
}

export function RolesListView({
  locale,
  tab,
  roles,
  permissions,
  permissionsError,
  canCreate = false,
}: {
  locale: Locale;
  tab: AccessRolesTab;
  roles: AdminRole[];
  permissions: AdminPermission[] | null;
  permissionsError?: QueryFailure;
  canCreate?: boolean;
}) {
  const onPermissions = tab === "permissions";
  const recordCount = onPermissions
    ? (permissions?.length ?? 0)
    : roles.length;

  return (
    <>
      <PageHeader
        title={t(locale, "admin.accessControlTitle")}
        description={t(locale, "admin.accessControlBody")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: recordCount })}
          </span>
        }
      />
      <PageListShell>
        <PageListTabNav
          activeId={tab}
          ariaLabel={t(locale, "admin.accessControlTitle")}
          tabs={[
            {
              id: "roles",
              label: t(locale, "admin.rolesTitle"),
              count: roles.length,
              href: "/roles",
            },
            {
              id: "permissions",
              label: t(locale, "admin.permissionsTitle"),
              count: permissions?.length,
              href: "/roles?tab=permissions",
            },
          ]}
        />
        {onPermissions ? (
          <>
            {permissionsError ? (
              <SectionFailure locale={locale} error={permissionsError} />
            ) : null}
            {permissions ? (
              <PermissionsCatalogGrid
                locale={locale}
                rows={permissions}
                canCreate={canCreate}
              />
            ) : null}
          </>
        ) : (
          <>
            {permissionsError ? (
              <SectionFailure locale={locale} error={permissionsError} />
            ) : null}
            <DataGrid
              locale={locale}
              features={LIST_GRID_FEATURES}
              mobilePrimaryColumnId="name"
              caption={t(locale, "admin.rolesTitle")}
              create={
                canCreate
                  ? {
                      label: t(locale, "admin.newRole"),
                      title: t(locale, "admin.newRole"),
                      description: t(locale, "admin.rolesBody"),
                      form: (
                        <CreateRoleForm
                          locale={locale}
                          permissions={permissions}
                          permissionsError={permissionsError}
                        />
                      ),
                    }
                  : undefined
              }
              rowIds={roles.map((role) => role.id)}
              viewHref="/roles/{id}"
              searchValues={roles.map((role) =>
                [role.code, role.name, role.status, role.description]
                  .filter(Boolean)
                  .join(" "),
              )}
              sortValues={roles.map((role) => ({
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
              rows={roles.map((role) => [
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
          </>
        )}
      </PageListShell>
    </>
  );
}
