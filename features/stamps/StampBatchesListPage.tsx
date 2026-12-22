import "server-only";

import Link from "next/link";
import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canCreateUid, canReadUid, hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import { listStampBatchesForFeature } from "@/features/stamps/api";
import {
  parseStampBatchesListUrlQuery,
  stampBatchStatusFacetOptions,
} from "@/features/stamps/list-query";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, ListPagePanel, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  ListGridSkeleton,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { UidAutoGeneratePanel } from "@/features/stamps/components/UidAutoGeneratePanel";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { formatDate, formatQty } from "@/lib/format";
import type { IssuableStampBatch } from "@/lib/platform-lists";
import { t, type Locale } from "@/lib/i18n";
import type { ListPaginationParams } from "@/lib/list-pagination";
import { toServerPagination } from "@/lib/list-pagination";
import { query, type FeatureResult } from "@/lib/query";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import { stampBatchListHref } from "@/lib/stamp-order";
import { stampOrderPath } from "@/lib/stamp-nav";
import { remainingIssueQty } from "@/features/workflows/workflow";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";

type StampBatchesListModel = {
  organizationId?: string;
  organizationParam: string;
  page: number;
  pageSize: number;
  status: string;
  showAutoGenerate: boolean;
};

async function loadStampBatchesListModel(
  actor: AuthUser,
  token: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampBatchesListModel>> {
  if (!canReadUid(actor)) return { kind: "forbidden" };

  const urlQuery = parseStampBatchesListUrlQuery(params);
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/batches",
    params,
  );
  const organizationParam = stampListOrganizationParam(
    urlQuery.organizationId,
    organizationId,
  );

  return {
    kind: "ok",
    data: {
      organizationId,
      organizationParam,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
      status: urlQuery.status,
      showAutoGenerate: hasAdminSystem(actor), // pragma: allowlist secret
    },
  };
}

async function StampBatchesListGrid({
  locale,
  user,
  organizationId,
  pagination,
  status,
}: {
  locale: Locale;
  user: AuthUser;
  organizationId: string;
  pagination: ListPaginationParams;
  status?: string;
}) {
  const [batchesPage, organizations] = await Promise.all([
    query((sessionToken) =>
      listStampBatchesForFeature(sessionToken, organizationId, {
        status: status ?? "APPROVED",
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    queryStampScopeOrganizations(),
  ]);

  if (!batchesPage.ok) {
    return <PageFailure locale={locale} error={batchesPage.error} />;
  }

  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const canGenerate = canCreateUid(user);
  const rows = batchesPage.data.data;
  const serverPagination = toServerPagination(
    batchesPage.data.pageInfo,
    pagination.pageSize,
    pagination.page,
  );

  return (
    <PageListShell locale={locale}>
      {canGenerate ? (
        <p className="list-page-note">{t(locale, "uid.batchesGenerateHint")}</p>
      ) : null}
      <ListPagePanel>
        <DataGrid
          locale={locale}
          features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
          serverPagination={serverPagination}
          initialPageSize={pagination.pageSize}
          exportFilename="egms-stamp-batches"
          toolbar={
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  value: status ?? "",
                  options: stampBatchStatusFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.status"),
                },
              ]}
            />
          }
          caption={t(locale, "nav.issueUids")}
          rowIds={rows.map((batch) => batch.id)}
          viewHref="/stamps/batches/{id}"
          columns={[
            { id: "batch", label: t(locale, "common.batch") },
            { id: "order", label: t(locale, "stamps.order") },
            { id: "organization", label: t(locale, "common.organization") },
            { id: "product", label: t(locale, "common.product") },
            { id: "marking", label: t(locale, "common.markingType") },
            { id: "quantity", label: t(locale, "common.quantity"), align: "right" },
            { id: "issued", label: t(locale, "common.issuedQty"), align: "right" },
            { id: "remaining", label: t(locale, "common.remaining"), align: "right" },
            { id: "created", label: t(locale, "common.created") },
            { id: "expires", label: t(locale, "common.expires") },
            { id: "status", label: t(locale, "common.status") },
          ]}
          empty={t(locale, "uid.batchesEmpty")}
          rows={rows.map((batch) => {
            const row = batch as IssuableStampBatch;
            const remaining = remainingIssueQty(batch);
            const org = row.organizationId ? orgById.get(row.organizationId) : undefined;
            return [
              batch.stampOrderId ? (
                <Link
                  key={`${batch.id}-b`}
                  href={stampBatchListHref(batch)}
                  className="page-crumb-link font-mono font-medium"
                >
                  {batch.batchNumber ?? batch.id.slice(0, 8)}
                </Link>
              ) : (
                <span key={`${batch.id}-b`} className="font-mono font-medium">
                  {batch.batchNumber ?? batch.id.slice(0, 8)}
                </span>
              ),
              batch.stampOrderId ? (
                <Link key={`${batch.id}-o`} href={stampOrderPath(batch.stampOrderId)} className="ui-link">
                  {row.orderNumber ?? batch.stampOrderId.slice(0, 8)}
                </Link>
              ) : (
                "—"
              ),
              org ? (
                <BilingualName
                  key={`${batch.id}-org`}
                  en={org.legalNameEn}
                  am={org.legalNameAm}
                  locale={locale}
                />
              ) : (
                row.organizationId?.slice(0, 8) ?? "—"
              ),
              row.productNameEn || row.productNameAm ? (
                <BilingualName
                  key={`${batch.id}-product`}
                  en={row.productNameEn ?? row.productId}
                  am={row.productNameAm}
                  locale={locale}
                />
              ) : (
                row.productId?.slice(0, 8) ?? "—"
              ),
              row.markingNameEn || row.markingNameAm ? (
                <BilingualName
                  key={`${batch.id}-marking`}
                  en={row.markingNameEn ?? row.markingTypeId}
                  am={row.markingNameAm}
                  locale={locale}
                />
              ) : (
                row.markingTypeId?.slice(0, 8) ?? "—"
              ),
              formatQty(batch.quantity, locale),
              formatQty(batch.issuedQuantity, locale),
              formatQty(remaining, locale),
              formatDate(batch.createdAt, locale),
              formatDate(batch.expiresAt, locale),
              <StatusBadge key={`${batch.id}-s`} status={batch.status} locale={locale} />,
            ];
          })}
        />
      </ListPagePanel>
    </PageListShell>
  );
}

export async function StampBatchesListPage({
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
  const model = await loadStampBatchesListModel(actor, token, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") return null;

  const {
    organizationId,
    organizationParam,
    page,
    pageSize,
    status,
    showAutoGenerate,
  } = model.data;
  const organizations = await queryStampScopeOrganizations();

  if (!organizationId) {
    return (
      <>
        <PageHeader
          locale={locale}
          title={t(locale, "uid.batchesTitle")}
          description={t(locale, "uid.batchesBody")}
          actions={
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value=""
                alsoClear={["page", "status"]}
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
        locale={locale}
        title={t(locale, "uid.batchesTitle")}
        description={t(locale, "uid.batchesBody")}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              alsoClear={["page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      {showAutoGenerate ? <UidAutoGeneratePanel locale={locale} /> : null}
      <Suspense
        fallback={
          <PageListShell locale={locale}>
            <ListGridSkeleton locale={locale} />
          </PageListShell>
        }
      >
        <StampBatchesListGrid
          locale={locale}
          user={actor}
          organizationId={organizationId}
          pagination={{ page, pageSize }}
          status={status}
        />
      </Suspense>
    </>
  );
}
