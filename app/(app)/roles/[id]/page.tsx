import { deleteRoleAction } from "@/lib/actions/admin";
import { getAdminRole, listAdminPermissions } from "@/lib/api/admin";
import {
  DetailField,
  DetailFieldGrid,
  DetailLayout,
  DetailPanel,
  RecordList,
  RecordRow,
} from "@/components/ui/DetailLayout";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { requireAdminPage } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query, queryRecord } from "@/lib/query";

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const locale = await getLocale();
  const { allowed } = await requireAdminPage();
  if (!allowed) return <ForbiddenState locale={locale} />;

  const { id } = await params;
  const [role, permissions] = await Promise.all([
    queryRecord((token) => getAdminRole(token, id)),
    query((token) => listAdminPermissions(token)),
  ]);
  if (!role.ok) {
    return <PageFailure locale={locale} error={role.error} />;
  }

  const selected = new Set([
    ...(role.data.permissionIds ?? []),
    ...(role.data.permissions ?? []).map((permission) => permission.id),
  ]);
  const assigned =
    permissions.ok
      ? permissions.data.filter((permission) => selected.has(permission.id))
      : [];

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
          <DetailPanel
            title={t(locale, "admin.permissions")}
            description={t(locale, "admin.assignedHint")}
          >
            {permissions.ok ? (
              assigned.length ? (
                <RecordList>
                  {assigned.map((permission) => (
                    <RecordRow
                      key={permission.id}
                      title={permission.name}
                      subtitle={permission.code}
                    />
                  ))}
                </RecordList>
              ) : (
                <p className="detail-empty">{t(locale, "admin.emptyPermissions")}</p>
              )
            ) : (
              <SectionFailure locale={locale} error={permissions.error} />
            )}
          </DetailPanel>
        }
        aside={
          <DetailPanel title={t(locale, "detail.registration")} className="detail-panel-aside">
            <DetailFieldGrid>
              <DetailField label={t(locale, "common.code")} value={role.data.code} mono />
              <DetailField
                label={t(locale, "admin.systemRole")}
                value={role.data.isSystem ? t(locale, "admin.systemRole") : "—"}
              />
            </DetailFieldGrid>
            {!role.data.isSystem ? (
              <ConfirmForm locale={locale} action={deleteRoleAction.bind(null, id)} className="mt-4">
                <Button type="submit" variant="danger" layout="full">
                  {t(locale, "admin.inactivate")}
                </Button>
              </ConfirmForm>
            ) : null}
          </DetailPanel>
        }
      />
    </>
  );
}
