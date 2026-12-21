import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { listJobSchedulesForFeature } from "@/features/jobs/api";
import {
  JobsListGrid,
  type JobsListGridModel,
} from "@/features/jobs/JobsListGrid";
import {
  parseListJobsQuery,
  safeParseListJobsQuery,
} from "@/features/jobs/schemas";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { hasAdminSystem } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function loadJobsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<JobsListGridModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const parsedQuery = safeParseListJobsQuery({
    page: one(params.page),
    pageSize: one(params.pageSize),
    limit: one(params.limit),
  });
  const urlQuery = parsedQuery.success
    ? parsedQuery.data
    : parseListJobsQuery({});
  const schedules = await query((token) =>
    listJobSchedulesForFeature(token, urlQuery),
  );
  if (!schedules.ok) return { kind: "error", error: schedules.error };

  const serverPagination = toServerPagination(
    schedules.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: schedules.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
      },
    },
  };
}

export async function JobsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadJobsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.jobsTitle")}
        description={t(locale, "admin.jobsBody")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
        actions={
          <ButtonLink href="/reports" variant="secondary">
            {t(locale, "nav.exports")}
          </ButtonLink>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <JobsListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
