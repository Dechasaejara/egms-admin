import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canCreateReports, canReadReports } from "@/lib/auth/permissions";
import {
  listReportDefinitionsForFeature,
  listReportJobsForFeature,
} from "@/features/reports/api";
import { RunReportPanel } from "@/features/reports/components/RunReportPanel";
import {
  ReportsListGrid,
  type ReportsListGridModel,
} from "@/features/reports/ReportsListGrid";
import { parseReportsListUrlQuery } from "@/features/reports/list-query";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";
import type { Paginated, ReportJob } from "@/lib/api/types";

type ReportsListModel = ReportsListGridModel & {
  jobsResult: QueryResult<Paginated<ReportJob>>;
  run?: string;
};

async function loadReportsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<ReportsListModel>> {
  if (!canReadReports(actor)) return { kind: "forbidden" };

  const urlQuery = parseReportsListUrlQuery(params);
  const canRun = canCreateReports(actor);
  const [definitions, jobs] = await Promise.all([
    query((token) => listReportDefinitionsForFeature(token)),
    query((token) =>
      listReportJobsForFeature(token, {
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
        limit: urlQuery.limit,
      }),
    ),
  ]);

  if (!definitions.ok) return { kind: "error", error: definitions.error };

  const serverPagination = jobs.ok
    ? toServerPagination(jobs.data.pageInfo, urlQuery.pageSize, urlQuery.page)
    : {
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
        totalItems: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      };

  return {
    kind: "ok",
    data: {
      definitions: definitions.data,
      jobs: jobs.ok ? jobs.data.data : [],
      jobsTotalItems: serverPagination.totalItems,
      canRun,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
        run: urlQuery.run,
      },
      jobsResult: jobs,
      run: urlQuery.run,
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
  const model = await loadReportsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { jobsResult, run, ...gridModel } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "reports.title")}
        description={t(locale, "reports.description")}
        meta={
          jobsResult.ok ? (
            <span>
              {t(locale, "grid.recordCount", { count: gridModel.jobsTotalItems })}
            </span>
          ) : null
        }
      />
      <PageListShell className="space-y-6">
        {gridModel.canRun && gridModel.definitions.length > 0 ? (
          <DetailPanel title={t(locale, "reports.runTitle")}>
            <RunReportPanel
              locale={locale}
              definitions={gridModel.definitions}
              initialCode={run}
            />
          </DetailPanel>
        ) : null}

        <Suspense fallback={<RouteSkeleton />}>
          {jobsResult.ok ? (
            <ReportsListGrid locale={locale} model={gridModel} />
          ) : (
            <>
              <ReportsListGrid
                locale={locale}
                model={{ ...gridModel, jobs: [], jobsTotalItems: 0 }}
              />
              <SectionFailure locale={locale} error={jobsResult.error} />
            </>
          )}
        </Suspense>
      </PageListShell>
    </>
  );
}
