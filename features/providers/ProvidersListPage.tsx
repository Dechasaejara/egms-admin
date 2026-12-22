import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listProvidersForFeature } from "@/features/providers/api";
import {
  ProvidersListGrid,
  type ProvidersListGridModel,
} from "@/features/providers/ProvidersListGrid";
import { parseProvidersListUrlQuery } from "@/features/providers/schemas";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

async function loadProvidersListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<ProvidersListGridModel>> {
  if (!hasAdminSystem(actor)) return { kind: "forbidden" }; // pragma: allowlist secret

  const urlQuery = parseProvidersListUrlQuery(params);
  const systems = await query((token) =>
    listProvidersForFeature(token, urlQuery),
  );
  if (!systems.ok) return { kind: "error", error: systems.error };

  const serverPagination = toServerPagination(
    systems.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: systems.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
        limit: serverPagination.pageSize,
      },
    },
  };
}

export async function ProvidersListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadProvidersListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "admin.providersTitle")} // pragma: allowlist secret
        description={t(locale, "admin.providersBody")} // pragma: allowlist secret
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <ProvidersListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
