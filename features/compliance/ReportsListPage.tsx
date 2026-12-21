import "server-only";

import { Suspense } from "react";
import type { AuthUser, SuspiciousReport } from "@/lib/api/types";
import { canReadCompliance } from "@/lib/auth/permissions";
import { listSuspiciousReportsForFeature } from "@/features/compliance/api";
import { CompliancePagedGrid } from "@/features/compliance/components/CompliancePagedGrid";
import {
  parseSuspiciousReportsListUrlQuery,
  type SuspiciousReportsListUrlQuery,
} from "@/features/compliance/list-query";
import { SUSPICIOUS_REPORT_LIST_STATUSES } from "@/features/compliance/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

type ReportsListModel = {
  rows: SuspiciousReport[];
  totalItems: number;
  listQuery: SuspiciousReportsListUrlQuery;
};

async function loadReportsListModel(
  actor: AuthUser,
  urlQuery: SuspiciousReportsListUrlQuery,
): Promise<FeatureResult<ReportsListModel>> {
  if (!canReadCompliance(actor)) return { kind: "forbidden" };

  const reports = await query((token) =>
    listSuspiciousReportsForFeature(token, {
      status: urlQuery.status,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!reports.ok) return { kind: "error", error: reports.error };

  const serverPagination = toServerPagination(
    reports.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: reports.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function ReportsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseSuspiciousReportsListUrlQuery(params);
  const model = await loadReportsListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, totalItems, listQuery } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "verification.reports")}
        description={t(locale, "verification.reporting")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: totalItems })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <CompliancePagedGrid
            locale={locale}
            page={listQuery.page}
            pageSize={listQuery.pageSize}
            totalItems={totalItems}
            facetParam="status"
            facetValue={listQuery.status}
            facetOptions={SUSPICIOUS_REPORT_LIST_STATUSES}
            facetAriaLabel={t(locale, "common.status")}
            exportFilename="egms-suspicious-reports"
            viewHref="/compliance/reports/{id}"
            mobilePrimaryColumnId="column-2"
            columns={[
              t(locale, "common.created"),
              t(locale, "common.status"),
              t(locale, "verification.publicReference"),
              t(locale, "verification.identifier"),
              t(locale, "common.reason"),
            ]}
            empty={t(locale, "verification.emptyReports")}
            rowIds={rows.map((report) => report.id)}
            rows={rows.map((report) => [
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
          />
        </Suspense>
      </PageListShell>
    </>
  );
}
