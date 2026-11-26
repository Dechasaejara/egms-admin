import { deleteRoleAction } from "@/lib/actions/admin";
import { getAdminRole, listAdminPermissions } from "@/lib/api/admin";
import { EditRoleForm } from "@/components/forms/EditRoleForm";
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
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { roleAssignedPermissions } from "@/lib/role-permissions";

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale }] = await Promise.all([params, loadPageBootstrap()]);
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const [role, permissions] = await Promise.all([
    queryRecord((token) => getAdminRole(token, id)),
    query((token) => listAdminPermissions(token)),
  ]);
  if (!role.ok) {
    return <PageFailure locale={locale} error={role.error} />;
  }

  const catalog = permissions.ok ? permissions.data : [];
  const assigned = roleAssignedPermissions(role.data, catalog);

  return (
    <>
      <PageHeader
        locale={locale}
        title={role.data.name}
        description={role.data.description}
        status={role.data.status}
        meta={<span className="font-mono">{role.data.code}</span>}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel title={t(locale, "detail.profile")}>
              <DetailFieldGrid>
                <DetailField label={t(locale, "common.code")} value={role.data.code} mono />
                <DetailField label={t(locale, "common.name")} value={role.data.name} />
                <DetailField
                  label={t(locale, "common.descriptionEn")}
                  value={role.data.description}
                />
                <DetailField
                  label={t(locale, "admin.systemRole")}
                  value={role.data.isSystem ? t(locale, "admin.systemRole") : undefined}
                />
                <DetailField
                  label={t(locale, "admin.isOrganizational")}
                  value={
                    role.data.isOrganizational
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
                viewHref={`/roles/${id}/permissions/{id}`}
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
                role={role.data}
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
            {!role.data.isSystem ? (
              <ConfirmForm
                locale={locale}
                action={deleteRoleAction.bind(null, id)}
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
