import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listIntegrationRequests } from "@/lib/api/edge";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps } from "@/lib/auth/permissions";
import { requireAdminPortalSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function IntegrationsPage() {
  const locale = await getLocale();
  const { user } = await requireAdminPortalSession();
  if (!canApproveStamps(user)) return <ForbiddenState locale={locale} />;
  const rows = await query((token) => listIntegrationRequests(token));
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.integrationsTitle")}
        description={t(locale, "ops.integrationsBody")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          viewHref="/integrations/{id}"
          exportFilename="egms-integration-requests"
          rowIds={rows.data.map((item) => item.id)}
          searchValues={rows.data.map((item) =>
            [item.operation, item.status, item.systemCode, item.correlationId].filter(Boolean).join(" "),
          )}
          columns={[
            t(locale, "ops.operation"),
            t(locale, "common.status"),
            t(locale, "common.created"),
          ]}
          empty={t(locale, "ops.emptyIntegrations")}
          rows={rows.data.map((item) => [
            <span key={`${item.id}-o`} className="font-mono">{item.operation ?? item.id.slice(0, 8)}</span>,
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            formatDate(item.createdAt, locale),
          ])}
        />
      </PageListShell>
    </>
  );
}
