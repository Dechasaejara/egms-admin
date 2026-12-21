import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { listComplianceAlerts } from "@/lib/api/compliance";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canReadCompliance } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function ComplianceAlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user } = session;
      if (!canReadCompliance(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const { status = "OPEN" } = params;
  const alerts = await query((token) => listComplianceAlerts(token, { status }));
  if (!alerts.ok) {
    return <PageFailure locale={locale} error={alerts.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "compliance.alerts")}
        description={t(locale, "compliance.description")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          mobilePrimaryColumnId="column-3"
          exportFilename="egms-compliance-alerts"
          viewHref="/compliance/alerts/{id}"
          rowIds={alerts.data.map((alert) => alert.id)}
          columns={[
            t(locale, "common.created"),
            t(locale, "common.status"),
            t(locale, "verification.severity"),
            t(locale, "common.title"),
          ]}
          empty={t(locale, "compliance.emptyAlerts")}
          rows={alerts.data.map((alert) => [
            formatDate(alert.createdAt, locale),
            <StatusBadge key={`${alert.id}-s`} status={alert.status} locale={locale} />,
            alert.severity ? (
              <StatusBadge key={`${alert.id}-sev`} status={alert.severity} locale={locale} />
            ) : (
              "—"
            ),
            alert.title ?? alert.message ?? alert.id.slice(0, 8),
          ])}
          searchValues={alerts.data.map((alert) =>
            [alert.title, alert.message, alert.ruleCode, alert.status, alert.severity, alert.id]
              .filter(Boolean)
              .join(" "),
          )}
        />
      </PageListShell>
    </>
  );
}
