import Link from "next/link";
import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { listIntegrationRequests } from "@/lib/api/edge";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canManageFactoryDevice } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function IntegrationsPage() {
  const { locale, session } = await loadPageBootstrap(true);
  const { user } = session;
  if (!canManageFactoryDevice(user)) return <ForbiddenState locale={locale} />;
  const rows = await query((token) => listIntegrationRequests(token));
  if (!rows.ok) return <PageFailure locale={locale} error={rows.error} />;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "nav.erpConnections")}
        description={t(locale, "ops.integrationsBody")}
      />
      <PageListShell>
        <p className="list-page-note">{t(locale, "ops.integrationEchoHint")}</p>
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
            <Link key={`${item.id}-o`} href={`/integrations/${item.id}`} className="ui-link font-mono">
              {item.operation ?? item.id.slice(0, 8)}
            </Link>,
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
            formatDate(item.createdAt, locale),
          ])}
        />
      </PageListShell>
    </>
  );
}
