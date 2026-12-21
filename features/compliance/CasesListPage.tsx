import "server-only";

import { Suspense } from "react";
import Link from "next/link";
import type { AuthUser, ComplianceCase } from "@/lib/api/types";
import {
  canInspectCompliance,
  canReadCompliance,
} from "@/lib/auth/permissions";
import {
  listComplianceCasesForFeature,
  listOfficerComplianceCasesForFeature,
} from "@/features/compliance/api";
import { CompliancePagedGrid } from "@/features/compliance/components/CompliancePagedGrid";
import {
  parseComplianceCasesListUrlQuery,
  type ComplianceCasesListUrlQuery,
} from "@/features/compliance/list-query";
import { COMPLIANCE_CASE_STATUSES } from "@/features/compliance/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

type CasesListModel = {
  rows: ComplianceCase[];
  totalItems: number;
  officerView: boolean;
  listQuery: ComplianceCasesListUrlQuery;
};

async function loadCasesListModel(
  actor: AuthUser,
  urlQuery: ComplianceCasesListUrlQuery,
): Promise<FeatureResult<CasesListModel>> {
  const officerView = canInspectCompliance(actor) && !canReadCompliance(actor);
  if (!canReadCompliance(actor) && !officerView) return { kind: "forbidden" };

  const cases = await query((token) =>
    officerView
      ? listOfficerComplianceCasesForFeature(token, {
          page: urlQuery.page,
          pageSize: urlQuery.pageSize,
        })
      : listComplianceCasesForFeature(token, {
          status: urlQuery.status,
          page: urlQuery.page,
          pageSize: urlQuery.pageSize,
        }),
  );
  if (!cases.ok) return { kind: "error", error: cases.error };

  const serverPagination = toServerPagination(
    cases.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: cases.data.data,
      totalItems: serverPagination.totalItems,
      officerView,
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function CasesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseComplianceCasesListUrlQuery(params);
  const model = await loadCasesListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, totalItems, officerView, listQuery } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={
          officerView
            ? t(locale, "compliance.officerCases")
            : t(locale, "compliance.cases")
        }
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
            facetValue={officerView ? undefined : listQuery.status}
            facetOptions={officerView ? [] : COMPLIANCE_CASE_STATUSES}
            facetAriaLabel={t(locale, "common.status")}
            showFacet={!officerView}
            exportFilename="egms-compliance-cases"
            viewHref="/compliance/cases/{id}"
            mobilePrimaryColumnId="column-3"
            columns={[
              t(locale, "common.created"),
              t(locale, "common.status"),
              t(locale, "compliance.assignOfficer"),
              t(locale, "common.title"),
            ]}
            empty={t(locale, "compliance.emptyCases")}
            rowIds={rows.map((item) => item.id)}
            rows={rows.map((item) => [
              formatDate(item.createdAt, locale),
              <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              item.assignedOfficerUserId ? (
                <Link
                  key={`${item.id}-o`}
                  href={`/users/${item.assignedOfficerUserId}`}
                  className="font-mono ui-link"
                >
                  {item.assignedOfficerUserId.slice(0, 8)}
                </Link>
              ) : (
                "—"
              ),
              item.title ?? item.id.slice(0, 8),
            ])}
          />
        </Suspense>
      </PageListShell>
    </>
  );
}
