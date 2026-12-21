import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import Link from "next/link";
import { listSuspiciousReports } from "@/lib/api/compliance";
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

export default async function SuspiciousReportsPage({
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

  const { status = "RECEIVED" } = params;
  const reports = await query((token) => listSuspiciousReports(token, { status }));
  if (!reports.ok) {
    return <PageFailure locale={locale} error={reports.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "verification.reports")}
        description={t(locale, "verification.reporting")}
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          mobilePrimaryColumnId="column-2"
          exportFilename="egms-suspicious-reports"
          viewHref="/compliance/reports/{id}"
          rowIds={reports.data.map((report) => report.id)}
          columns={[
            t(locale, "common.created"),
            t(locale, "common.status"),
            t(locale, "verification.publicReference"),
            t(locale, "verification.identifier"),
            t(locale, "common.reason"),
          ]}
          empty={t(locale, "verification.emptyReports")}
          rows={reports.data.map((report) => [
            formatDate(report.createdAt, locale),
            <StatusBadge key={`${report.id}-s`} status={report.status} locale={locale} />,
            report.publicReference ? (
              <span key={`${report.id}-ref`} className="font-mono">
                {report.publicReference}
              </span>
            ) : (
              "—"
            ),
            report.identifier ? (
              <span key={`${report.id}-id`} className="font-mono">
                {report.identifier}
              </span>
            ) : (
              "—"
            ),
            report.reason ?? "—",
          ])}
          searchValues={reports.data.map((report) =>
            [
              report.publicReference,
              report.identifier,
              report.reason,
              report.description,
              report.status,
            ]
              .filter(Boolean)
              .join(" "),
          )}
        />
      </PageListShell>
    </>
  );
}
