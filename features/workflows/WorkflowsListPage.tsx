import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import {
  listWorkflowInstancesForFeature,
  listWorkflowsForFeature,
} from "@/features/workflows/api";
import {
  WorkflowsListGrid,
  type WorkflowsListGridModel,
} from "@/features/workflows/WorkflowsListGrid";
import { parseWorkflowsListUrlQuery } from "@/features/workflows/schemas";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult, type QueryFailure } from "@/lib/query";

async function loadWorkflowsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<
  FeatureResult<
    WorkflowsListGridModel & {
      instancesError?: QueryFailure;
    }
  >
> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const urlQuery = parseWorkflowsListUrlQuery(params);
  const [workflows, instances] = await Promise.all([
    query((token) => listWorkflowsForFeature(token, urlQuery)),
    query((token) => listWorkflowInstancesForFeature(token, urlQuery)),
  ]);
  if (!workflows.ok) return { kind: "error", error: workflows.error };

  const serverPagination = toServerPagination(
    workflows.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: workflows.data.data,
      totalItems: serverPagination.totalItems,
      instances: instances.ok ? instances.data.data : [],
      instanceTotalItems: instances.ok ? instances.data.pageInfo.totalItems : 0,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
      },
      instancesError: instances.ok ? undefined : instances.error,
    },
  };
}

export async function WorkflowsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadWorkflowsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { instancesError, ...gridModel } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.workflowsTitle")} // pragma: allowlist secret
        description={t(locale, "admin.workflowsBody")} // pragma: allowlist secret
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <WorkflowsListGrid locale={locale} model={gridModel} />
          {instancesError ? (
            <>
              <ListSection
                title={t(locale, "admin.instances")} // pragma: allowlist secret
              >
                <SectionFailure locale={locale} error={instancesError} />
              </ListSection>
            </>
          ) : null}
        </Suspense>
      </PageListShell>
    </>
  );
}
