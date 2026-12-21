import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { listInspectionTemplatesForFeature } from "@/features/inspection-templates/api";
import {
  InspectionTemplatesListGrid,
  type InspectionTemplatesListGridModel,
} from "@/features/inspection-templates/InspectionTemplatesListGrid";
import {
  parseListInspectionTemplatesQuery,
  safeParseListInspectionTemplatesQuery,
} from "@/features/inspection-templates/schemas";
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

async function loadInspectionTemplatesListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<InspectionTemplatesListGridModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" };

  const parsedQuery = safeParseListInspectionTemplatesQuery({
    page: one(params.page),
    pageSize: one(params.pageSize),
    limit: one(params.limit),
  });
  const urlQuery = parsedQuery.success
    ? parsedQuery.data
    : parseListInspectionTemplatesQuery({});
  const templates = await query((token) =>
    listInspectionTemplatesForFeature(token, urlQuery),
  );
  if (!templates.ok) return { kind: "error", error: templates.error };

  const serverPagination = toServerPagination(
    templates.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: templates.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
      },
    },
  };
}

export async function InspectionTemplatesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadInspectionTemplatesListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.inspectionTemplatesTitle")}
        description={t(locale, "admin.inspectionTemplatesBody")}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <InspectionTemplatesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
