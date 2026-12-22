import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { listFieldOfficersForFeature } from "@/features/field-officers/api";
import {
  canCreateFieldOfficers,
  canManageFieldOfficers,
  canReadFieldOfficers,
} from "@/lib/auth/permissions";
import {
  FieldOfficersListGrid,
  type FieldOfficersListGridModel,
} from "@/features/field-officers/FieldOfficersListGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";
import {
  parseFieldOfficersListUrlQuery,
  type FieldOfficersListUrlQuery,
} from "@/features/field-officers/field-officers-list-query";

async function loadFieldOfficersListModel(
  actor: AuthUser,
  urlQuery: FieldOfficersListUrlQuery,
): Promise<FeatureResult<FieldOfficersListGridModel>> {
  if (!canReadFieldOfficers(actor)) return { kind: "forbidden" };

  const officers = await query((token) =>
    listFieldOfficersForFeature(token, {
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
      status: urlQuery.status,
    }),
  );
  if (!officers.ok) return { kind: "error", error: officers.error };

  const serverPagination = toServerPagination(
    officers.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: officers.data.data,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateFieldOfficers(actor),
      allowManage: canManageFieldOfficers(actor),
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function FieldOfficersListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseFieldOfficersListUrlQuery(params);
  const model = await loadFieldOfficersListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "fieldOfficers.title")}
        description={t(locale, "fieldOfficers.description")}
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", {
              count: model.data.totalItems,
            })}
          </span>
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <FieldOfficersListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
