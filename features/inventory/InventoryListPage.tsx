import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canReadStamps } from "@/lib/auth/permissions";
import { InventoryListContent } from "@/features/inventory/components/InventoryListContent";
import { parseInventoryListUrlQuery } from "@/features/inventory/list-query";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  ListGridSkeleton,
  SectionFailure,
} from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import {
  ensureInventoryListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";
import type { FeatureResult } from "@/lib/query";

type InventoryListModel = {
  organizationId?: string;
  organizationParam: string;
  view: ReturnType<typeof parseInventoryListUrlQuery>["view"];
  batchId?: string;
  status?: string;
  page: number;
  pageSize: number;
};

async function loadInventoryListModel(
  actor: AuthUser,
  token: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<InventoryListModel>> {
  if (!canReadStamps(actor)) return { kind: "forbidden" };

  const urlQuery = parseInventoryListUrlQuery(params);
  const organizationId = await ensureInventoryListOrganizationScope(token, params);
  const organizationParam = stampListOrganizationParam(
    urlQuery.organizationId,
    organizationId,
  );

  return {
    kind: "ok",
    data: {
      organizationId,
      organizationParam,
      view: urlQuery.view,
      batchId: urlQuery.batchId,
      status: urlQuery.status,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    },
  };
}

export async function InventoryListPage({
  locale,
  actor,
  token,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  token: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadInventoryListModel(actor, token, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") return null;

  const { organizationId, organizationParam, view, batchId, status, page, pageSize } =
    model.data;
  const organizations = await queryStampScopeOrganizations();
  const stampListFilters = {
    ...(batchId ? { batchId } : {}),
    ...(status ? { status } : {}),
  };

  if (!organizationId) {
    return (
      <>
        <PageHeader
          title={t(locale, "inventory.title")}
          description={t(locale, "inventory.platformDescription")}
          locale={locale}
          actions={
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value=""
                alsoClear={["batchId", "page", "status"]}
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )
          }
        />
        <PageListShell locale={locale}>
          <PageEmptyState>{t(locale, "common.selectOrganization")}</PageEmptyState>
        </PageListShell>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={t(locale, "inventory.title")}
        description={t(locale, "inventory.platformDescription")}
        locale={locale}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              alsoClear={["batchId", "page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <Suspense
        key={`${view}:${page}:${pageSize}:${batchId ?? ""}:${status ?? ""}:${organizationId}`}
        fallback={
          <PageListShell locale={locale}>
            <ListGridSkeleton locale={locale} />
          </PageListShell>
        }
      >
        <InventoryListContent
          locale={locale}
          user={actor}
          organizationId={organizationId}
          pagination={{ page, pageSize }}
          view={view}
          batchId={batchId}
          status={status}
          stampListFilters={stampListFilters}
        />
      </Suspense>
    </>
  );
}
