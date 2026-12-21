import "server-only";

import { Suspense } from "react";
import Link from "next/link";
import type { AuthUser, IntegrationRequest } from "@/lib/api/types";
import { canManageFactoryDevice } from "@/lib/auth/permissions";
import { listIntegrationRequestsForFeature } from "@/features/integrations/api";
import { IntegrationsPagedGrid } from "@/features/integrations/components/IntegrationsPagedGrid";
import {
  parseIntegrationsListUrlQuery,
  type IntegrationsListUrlQuery,
} from "@/features/integrations/list-query";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";

type IntegrationsListModel = {
  rows: IntegrationRequest[];
  totalItems: number;
  listQuery: IntegrationsListUrlQuery;
};

async function loadIntegrationsListModel(
  actor: AuthUser,
  urlQuery: IntegrationsListUrlQuery,
): Promise<FeatureResult<IntegrationsListModel>> {
  if (!canManageFactoryDevice(actor)) return { kind: "forbidden" };

  const rows = await query((token) =>
    listIntegrationRequestsForFeature(token, {
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!rows.ok) return { kind: "error", error: rows.error };

  const serverPagination = toServerPagination(
    rows.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: rows.data.data,
      totalItems: serverPagination.totalItems,
      listQuery: {
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function IntegrationsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseIntegrationsListUrlQuery(params);
  const model = await loadIntegrationsListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const { rows, totalItems, listQuery } = model.data;

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "nav.erpConnections")}
        description={t(locale, "ops.integrationsBody")}
        meta={
          <span>{t(locale, "grid.recordCount", { count: totalItems })}</span>
        }
      />
      <PageListShell>
        <p className="list-page-note">{t(locale, "ops.integrationEchoHint")}</p>
        <Suspense fallback={<RouteSkeleton />}>
          <IntegrationsPagedGrid
            locale={locale}
            page={listQuery.page}
            pageSize={listQuery.pageSize}
            totalItems={totalItems}
            exportFilename="egms-integration-requests"
            viewHref="/integrations/{id}"
            mobilePrimaryColumnId="column-0"
            columns={[
              t(locale, "ops.operation"),
              t(locale, "common.status"),
              t(locale, "common.created"),
            ]}
            empty={t(locale, "ops.emptyIntegrations")}
            rowIds={rows.map((item) => item.id)}
            rows={rows.map((item) => [
              <Link
                key={`${item.id}-o`}
                href={`/integrations/${item.id}`}
                className="ui-link font-mono"
              >
                {item.operation ?? item.id.slice(0, 8)}
              </Link>,
              <StatusBadge
                key={`${item.id}-s`}
                status={item.status}
                locale={locale}
              />,
              formatDate(item.createdAt, locale),
            ])}
          />
        </Suspense>
      </PageListShell>
    </>
  );
}
