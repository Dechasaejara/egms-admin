import { deleteRoleAction } from "@/lib/actions/admin";
import type { AdminPermission, AdminRole } from "@/lib/api/types";
import { EditRoleForm } from "@/features/roles/forms/EditRoleForm";
import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { LifecycleAside, lifecycleFormClass } from "@/components/ui/LifecycleAside";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionFailure } from "@/components/ui/QueryState";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";

export function RoleDetailView({
  locale,
  roleId,
  role,
  permissions,
  assigned,
}: {
  locale: Locale;
  roleId: string;
  role: AdminRole;
  permissions: QueryResult<AdminPermission[]>;
  assigned: AdminPermission[];
}) {
  return (
    <>
      <PageHeader
        locale={locale}
        title={role.name}
        description={role.description}
        status={role.status}
        meta={<span className="font-mono">{role.code}</span>}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.code")} value={role.code} mono />
                <DetailField label={t(locale, "common.name")} value={role.name} />
                <DetailField
                  label={t(locale, "common.descriptionEn")}
                  value={role.description}
                />
                <DetailField
                  label={t(locale, "admin.systemRole")}
                  value={role.isSystem ? t(locale, "admin.systemRole") : undefined}
                />
                <DetailField
                  label={t(locale, "admin.isOrganizational")}
                  value={
                    role.isOrganizational
                      ? t(locale, "admin.organizationalYes")
                      : t(locale, "admin.organizationalNo")
                  }
                />
              </DetailFieldGrid>
            </DetailPanel>

            <DetailPanel
              title={t(locale, "admin.permissions")}
              description={t(locale, "admin.assignedHint")}
            >
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-role-permissions"
                viewHref={`/roles/${roleId}/permissions/{id}`}
                rowIds={assigned.map((permission) => permission.id)}
                columns={[
                  t(locale, "common.code"),
                  t(locale, "admin.permissionAllows"),
                  t(locale, "admin.resource"),
                ]}
                rows={assigned.map((permission) => [
                  <span key={`${permission.id}-code`} className="font-mono font-medium">
                    {permission.code}
                  </span>,
                  permission.description?.trim() || permission.name,
                  permission.resource ?? "—",
                ])}
                searchValues={assigned.map((permission) =>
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
                sortValues={assigned.map((permission) => ({
                  code: permission.code,
                  name: permission.name,
                  resource: permission.resource,
                }))}
                empty={t(locale, "admin.emptyPermissions")}
              />
              {!permissions.ok ? (
                <SectionFailure locale={locale} error={permissions.error} />
              ) : null}
            </DetailPanel>

            <DetailPanel
              title={t(locale, "admin.editRoleTitle")}
              description={t(locale, "admin.editRoleBody")}
              className="access-role-edit"
            >
              <EditRoleForm
                locale={locale}
                role={role}
                permissions={permissions.ok ? permissions.data : null}
                permissionsError={permissions.ok ? undefined : permissions.error}
              />
            </DetailPanel>
          </>
        }
        aside={
          <LifecycleAside
            locale={locale}
            title={t(locale, "admin.rolesTitle")}
            description={t(locale, "common.lifecycleHint")}
          >
            {!role.isSystem ? (
              <ConfirmForm
                locale={locale}
                action={deleteRoleAction.bind(null, roleId)}
                className={lifecycleFormClass}
              >
                <Button type="submit" variant="danger" layout="full">
                  {t(locale, "admin.inactivate")}
                </Button>
              </ConfirmForm>
            ) : null}
          </LifecycleAside>
        }
      />
    </>
  );
}
