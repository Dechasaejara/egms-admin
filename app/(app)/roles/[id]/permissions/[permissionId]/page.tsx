import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminRole, listAdminPermissions } from "@/lib/api/admin";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
} from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { query, queryRecord } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { roleAssignedPermissions } from "@/lib/role-permissions";

export default async function RolePermissionPage({
  params,
}: {
  params: Promise<{ id: string; permissionId: string }>;
}) {
  const [{ id, permissionId }, { locale }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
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
      <PageHeader
        locale={locale}
        title={permission.name}
        description={role.data.name}
        breadcrumbLabels={{
          [id]: role.data.name,
        }}
        meta={<span className="font-mono">{permission.code}</span>}
      />

      <DetailLayout
        main={
          <DetailPanel title={t(locale, "detail.profile")}>
            <DetailFieldGrid>
              <DetailField label={t(locale, "common.code")} value={permission.code} mono />
              <DetailField label={t(locale, "common.name")} value={permission.name} />
              <DetailField label={t(locale, "admin.resource")} value={permission.resource} />
              <DetailField label={t(locale, "admin.actionName")} value={permission.action} />
              <DetailField label={t(locale, "common.descriptionEn")} value={permission.description} />
              <DetailField
                label={t(locale, "admin.sensitive")}
                value={permission.isSensitive ? t(locale, "admin.sensitive") : undefined}
              />
              <DetailField
                label={t(locale, "admin.rolesTitle")}
                value={
                  <Link href={`/roles/${id}`} className="ui-link">
                    {role.data.name}
                  </Link>
                }
              />
            </DetailFieldGrid>
          </DetailPanel>
        }
      />
    </>
  );
}
