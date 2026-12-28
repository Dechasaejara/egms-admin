import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminRole, listAdminPermissions } from "@/lib/api/admin";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailOverviewCard,
  DetailOverviewSplit,
} from "@dechasaejara/react";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { roleAssignedPermissions } from "@/lib/role-permissions";

export async function RolePermissionPage({
  locale,
  actor,
  id,
  permissionId,
}: {
  locale: Locale;
  actor: AuthUser;
  id: string;
  permissionId: string;
}) {
  if (!hasAdminSystem(actor)) return <ForbiddenState locale={locale} />;

  const [role, permissions] = await Promise.all([
    queryRecord((token) => getAdminRole(token, id)),
    query((token) => listAdminPermissions(token)),
  ]);
  if (!role.ok) {
    return <PageFailure locale={locale} error={role.error} />;
  }

  const catalog = permissions.ok ? permissions.data : [];
  const assigned = roleAssignedPermissions(role.data, catalog);
  const permission =
    assigned.find((item) => item.id === permissionId || item.code === permissionId) ??
    catalog.find((item) => item.id === permissionId);
  if (
    !permission ||
    !assigned.some((item) => item.id === permission.id || item.code === permission.code)
  ) {
    notFound();
  }

  return (
    <>
      <DetailBreadcrumbBar
        LinkComponent={Link}
        backHref={`/roles/${id}`}
        parentLabel={role.data.name}
        currentLabel={permission.name}
        entityCode={permission.code}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon="shield"
        ariaLabel={t(locale, "common.entitySummary")}
        title={permission.name}
        subtitle={
          <Link href={`/roles/${id}`} className="ui-link">
            {role.data.name}
          </Link>
        }
        meta={[
          {
            id: "code",
            label: t(locale, "common.code"),
            value: permission.code,
            icon: "uid",
            mono: true,
          },
          {
            id: "name",
            label: t(locale, "common.name"),
            value: permission.name,
            icon: "shield",
          },
          {
            id: "role",
            label: t(locale, "roles.rolesTitle"),
            value: (
              <Link href={`/roles/${id}`} className="ui-link">
                {role.data.name}
              </Link>
            ),
            icon: "shield",
          },
        ]}
      />

      <DetailLayout
        main={
          <DetailPanel
            id="role-permission-overview"
            title={t(locale, "detail.profile")}
            tabLabel={t(locale, "detail.overview")}
            tabIcon="overview"
          >
            <DetailOverviewSplit
              overview={
                <DetailOverviewCard
                  title={t(locale, "detail.profile")}
                  icon="shield"
                >
                  <DetailFieldGrid>
                    <DetailField
                      icon="uid"
                      label={t(locale, "common.code")}
                      value={permission.code}
                      mono
                    />
                    <DetailField label={t(locale, "common.name")} value={permission.name} />
                    <DetailField
                      label={t(locale, "roles.resource")}
                      value={permission.resource}
                    />
                    <DetailField label={t(locale, "roles.actionName")} value={permission.action} />
                    <DetailField
                      label={t(locale, "common.descriptionEn")}
                      value={permission.description}
                    />
                    <DetailField
                      label={t(locale, "roles.sensitive")}
                      value={permission.isSensitive ? t(locale, "roles.sensitive") : undefined}
                    />
                    <DetailField
                      label={t(locale, "roles.rolesTitle")}
                      value={
                        <Link href={`/roles/${id}`} className="ui-link">
                          {role.data.name}
                        </Link>
                      }
                    />
                  </DetailFieldGrid>
                </DetailOverviewCard>
              }
            />
          </DetailPanel>
        }
      />
    </>
  );
}