import "server-only";

import { Suspense } from "react";
import type { AuthUser, ComplianceAlert } from "@/lib/api/types";
import { canReadCompliance } from "@/lib/auth/permissions";
import { listComplianceAlertsForFeature } from "@/features/compliance/api";
import { CompliancePagedGrid } from "@/features/compliance/components/CompliancePagedGrid";
import {
  parseComplianceAlertsListUrlQuery,
  type ComplianceAlertsListUrlQuery,
} from "@/features/compliance/list-query";
import {
  COMPLIANCE_ALERT_STATUSES,
  COMPLIANCE_SEVERITIES,
} from "@/features/compliance/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

type AlertsListModel = {
  rows: ComplianceAlert[];
  totalItems: number;
  listQuery: ComplianceAlertsListUrlQuery;
};

async function loadAlertsListModel(
  actor: AuthUser,
  urlQuery: ComplianceAlertsListUrlQuery,
): Promise<FeatureResult<AlertsListModel>> {
  if (!canReadCompliance(actor)) return { kind: "forbidden" };

  const alerts = await query((token) =>
    listComplianceAlertsForFeature(token, {
      status: urlQuery.status,
      severity: urlQuery.severity,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!alerts.ok) return { kind: "error", error: alerts.error };

  const serverPagination = toServerPagination(
    alerts.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: alerts.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function AlertsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseComplianceAlertsListUrlQuery(params);
  const model = await loadAlertsListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, totalItems, listQuery } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "compliance.alerts")}
        description={t(locale, "compliance.description")}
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
            facetOptions={COMPLIANCE_ALERT_STATUSES}
            facetAriaLabel={t(locale, "common.status")}
            extraFacets={[
              {
                param: "severity",
                value: listQuery.severity ?? "",
                options: COMPLIANCE_SEVERITIES.map((value) => ({
                  value,
                  label: statusLabel(locale, value),
                })),
                placeholder: t(locale, "grid.allValues"),
                ariaLabel: t(locale, "verification.severity"),
              },
            ]}
            exportFilename="egms-compliance-alerts"
            viewHref="/compliance/alerts/{id}"
            mobilePrimaryColumnId="column-3"
            columns={[
              t(locale, "common.created"),
              t(locale, "common.status"),
              t(locale, "verification.severity"),
              t(locale, "common.title"),
            ]}
            empty={t(locale, "compliance.emptyAlerts")}
            rowIds={rows.map((alert) => alert.id)}
            rows={rows.map((alert) => [
              formatDate(alert.createdAt, locale),
              <StatusBadge key={`${alert.id}-s`} status={alert.status} locale={locale} />,
              alert.severity ? (
                <StatusBadge key={`${alert.id}-sev`} status={alert.severity} locale={locale} />
              ) : (
                "—"
              ),
              alert.title ?? alert.message ?? alert.id.slice(0, 8),
            ])}
          />
        </Suspense>
      </PageListShell>
    </>
  );
}
