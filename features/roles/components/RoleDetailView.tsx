import Link from "next/link";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewCard,
  DetailOverviewSplit,
  DetailSummaryStrip,
  DetailTabTableCard,
  lifecycleFormClass,
} from "@dechasaejara/react";
import { deleteRoleAction } from "@/lib/actions/admin"; // pragma: allowlist secret
import type { AdminPermission, AdminRole } from "@/lib/api/types"; // pragma: allowlist secret
import { EditRoleForm } from "@/features/roles/forms/EditRoleForm";

import { DataGrid } from "@/components/ui/DataGrid";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";

import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { SectionFailure } from "@/components/ui/QueryState";
import { titleCase } from "@/lib/format";
import type { QueryResult } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";

function recordsLabel(locale: Locale, count: number) {
  return t(locale, "common.recordsShown", { count: String(count) });
}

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
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref="/roles"
        parentLabel={t(locale, "nav.roles")}
        currentLabel={role.name}
        entityCode={role.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={role.name}
        subtitle={role.description}
        status={role.status}
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: role.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "name",
            label: t(locale, "common.name"),
            value: role.name,
            icon: "shield",
          },
          {
            id: "system",
            label: t(locale, "roles.systemRole"),
            value: role.isSystem ? t(locale, "roles.systemRole") : undefined,
            icon: "audit",
          },
          {
            id: "org",
            label: t(locale, "roles.isOrganizational"),
            value: role.isOrganizational
              ? t(locale, "roles.organizationalYes")
              : t(locale, "roles.organizationalNo"),
            icon: "org",
          },
        ]}
      />

      <DetailSummaryStrip
        ariaLabel={t(locale, "common.keyMetrics")}
        metrics={[
          {
            id: "permissions",
            label: t(locale, "roles.permissions"),
            value: assigned.length,
            tone: "primary",
            icon: "shield",
            tabId: "role-permissions",
          },
        ]}
      />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="role-overview"
              title={t(locale, "detail.profile")}
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DetailOverviewCard
                    title={t(locale, "detail.profile")}
                    description={t(locale, "users.rolePermissionsHint")}
                    icon="shield"
                  >
                    <DetailFieldGrid>
                      <DetailField
                        icon="uid"
                        label={t(locale, "common.code")}
                        value={role.code}
                        mono
                      />
                      <DetailField
                        label={t(locale, "common.name")}
                        value={role.name}
                      />
                      <DetailField
                        label={t(locale, "common.descriptionEn")}
                        value={role.description}
                      />
                      <DetailField
                        label={t(locale, "roles.systemRole")}
                        value={role.isSystem ? t(locale, "roles.systemRole") : undefined}
                      />
                      <DetailField
                        label={t(locale, "roles.isOrganizational")}
                        value={
                          role.isOrganizational
                            ? t(locale, "roles.organizationalYes")
                            : t(locale, "roles.organizationalNo")
                        }
                      />
                    </DetailFieldGrid>
                  </DetailOverviewCard>
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "roles.rolesTitle")}
                    description={t(locale, "common.lifecycleHint")}
                    status={role.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(role.status ?? "")}</strong>
                      </>
                    }
                  >
                    {!role.isSystem ? (
                      <ConfirmForm
                        locale={locale}
                        action={deleteRoleAction.bind(null, roleId)}
                        className={lifecycleFormClass}
                      >
                        <Button type="submit" variant="danger" layout="full">
                          {t(locale, "roles.inactivate")}
                        </Button>
                      </ConfirmForm>
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            <DetailTabTableCard
              id="role-permissions"
              title={t(locale, "roles.permissions")}
              description={t(locale, "roles.assignedHint")}
              tabIcon="shield"
              recordsLabel={recordsLabel(locale, assigned.length)}
            >
              <DataGrid
                locale={locale}
                features={NESTED_GRID_FEATURES}
                exportFilename="egms-role-permissions"
                viewHref={`/roles/${roleId}/permissions/{id}`}
                rowIds={assigned.map((permission) => permission.id)}
                columns={[
                  t(locale, "common.code"),
                  t(locale, "roles.permissionAllows"),
                  t(locale, "roles.resource"),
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
                empty={t(locale, "roles.emptyPermissions")}
              />
              {!permissions.ok ? (
                <SectionFailure locale={locale} error={permissions.error} />
              ) : null}
            </DetailTabTableCard>

            <DetailPanel
              id="role-edit"
              title={t(locale, "roles.editRoleTitle")}
              description={t(locale, "roles.editRoleBody")}
              tabIcon="edit"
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
      />
    </>
  );
}
