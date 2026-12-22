import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canOrderStamps, canReadStamps } from "@/lib/auth/permissions";
import { listStampOrdersForFeature } from "@/features/stamps/api";
import { parseStampOrdersListUrlQuery } from "@/features/stamps/list-query";
import { stampOrderCreateGrid } from "@/features/stamps/forms/stampOrderCreateGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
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
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { formatDate, formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import type { ListPaginationParams } from "@/lib/list-pagination";
import { query, queryPublic, type FeatureResult } from "@/lib/query";
import {
  readCachedMarkingTypes,
  readCachedOrgFacilities,
  readCachedOrgProducts,
  readCachedPorts,
} from "@/lib/stamps/reference-lists";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import { stampOrderMetrics } from "@/lib/stamp-grid";
import {
  parseStampOrderListStatus,
  stampOrderStatusFacetOptions,
} from "@/lib/stamp-orders-list";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";

type StampOrdersListModel = {
  organizationId?: string;
  organizationParam: string;
  page: number;
  pageSize: number;
  status?: string;
};

async function loadStampOrdersListModel(
  actor: AuthUser,
  token: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampOrdersListModel>> {
  if (!canReadStamps(actor)) return { kind: "forbidden" };

  const urlQuery = parseStampOrdersListUrlQuery(params);
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/orders",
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
    },
  };
}

async function StampOrdersListGrid({
  locale,
  user,
  organizationId,
  pagination,
  status: statusParam,
}: {
  locale: Locale;
  user: AuthUser;
  organizationId: string;
  pagination: ListPaginationParams;
  status?: string;
}) {
  const status = parseStampOrderListStatus(statusParam);
  const canCreateOrder = canOrderStamps(user);

  const [ordersPage, organizations] = await Promise.all([
    query((sessionToken) =>
      listStampOrdersForFeature(sessionToken, organizationId, {
        status,
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    queryStampScopeOrganizations(),
  ]);

  if (!ordersPage.ok) {
    return <PageFailure locale={locale} error={ordersPage.error} />;
  }

  const portById = new Map<string, { id: string; nameEn?: string; nameAm?: string }>();
  let stampOrderCreate: ReturnType<typeof stampOrderCreateGrid> | undefined;

  if (canCreateOrder) {
    const [facilities, products, markingTypes, portsResult] = await Promise.all([
      query((token) => readCachedOrgFacilities(token, organizationId)),
      query((token) => readCachedOrgProducts(token, organizationId)),
      query((token) => readCachedMarkingTypes(token)),
      queryPublic(() => readCachedPorts()),
    ]);
    const ports = portsResult.ok ? portsResult.data : [];
    for (const port of ports) {
      portById.set(port.id, port);
    }
    stampOrderCreate = stampOrderCreateGrid({
      locale,
      user,
      organizations,
      facilities: facilities.ok ? facilities.data : [],
      products: products.ok ? products.data : [],
      markingTypes,
      ports,
      organizationId,
    });
  }

  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );

  const rows = ordersPage.data.data;
  const serverPagination = toServerPagination(
    ordersPage.data.pageInfo,
    pagination.pageSize,
    pagination.page,
  );

  return (
    <PageListShell locale={locale}>
      <DataGrid
        locale={locale}
        features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
        serverPagination={serverPagination}
        initialPageSize={pagination.pageSize}
        exportFilename="egms-stamp-orders"
        toolbar={
          <ServerListToolbar
            locale={locale}
            facets={[
              {
                value: status ?? "",
                options: stampOrderStatusFacetOptions(locale),
                placeholder: t(locale, "grid.allValues"),
                ariaLabel: t(locale, "common.status"),
              },
            ]}
          />
        }
        create={stampOrderCreate}
        rowIds={rows.map((order) => order.id)}
        viewHref="/stamps/orders/{id}"
        columns={[
          { id: "order", label: t(locale, "common.order") },
          { id: "organization", label: t(locale, "common.organization") },
          { id: "location", label: t(locale, "stamps.location") },
          { id: "lines", label: t(locale, "stamps.items") },
          { id: "quantity", label: t(locale, "common.quantity"), align: "right" },
          { id: "batches", label: t(locale, "stamps.batches"), align: "right" },
          { id: "delivery", label: t(locale, "common.requestedDelivery") },
          { id: "created", label: t(locale, "common.created") },
          { id: "status", label: t(locale, "common.status") },
        ]}
        empty={
          status ? t(locale, "grid.noResults") : t(locale, "stamps.empty")
        }
        rows={rows.map((order) => {
          const org = orgById.get(order.organizationId);
          const metrics = stampOrderMetrics(order);
          const port = order.port ?? (order.portId ? portById.get(order.portId) : undefined);
          const locationEn =
            order.facility?.nameEn ??
            port?.nameEn ??
            order.facilityId ??
            order.portId;
          const locationAm = order.facility?.nameAm ?? port?.nameAm;
          return [
            <span key={order.id} className="font-mono">
              {order.orderNumber ?? order.id.slice(0, 8)}
            </span>,
            <BilingualName
              key={`${order.id}-o`}
              en={org?.legalNameEn ?? order.organizationId}
              am={org?.legalNameAm}
              locale={locale}
            />,
            <BilingualName
              key={`${order.id}-f`}
              en={locationEn}
              am={locationAm}
              locale={locale}
            />,
            metrics.lineCount ? String(metrics.lineCount) : "—",
            metrics.requestedTotal ? formatQty(metrics.requestedTotal, locale) : "—",
            metrics.batchCount ? String(metrics.batchCount) : "—",
            formatDate(order.requestedDeliveryDate, locale),
            formatDate(order.createdAt, locale),
            <StatusBadge key={`${order.id}-s`} status={order.status} locale={locale} />,
          ];
        })}
      />
    </PageListShell>
  );
}

export async function StampOrdersListPage({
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
  const model = await loadStampOrdersListModel(actor, token, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") return null;

  const { organizationId, organizationParam, page, pageSize, status } = model.data;
  const organizations = await queryStampScopeOrganizations();

  if (!organizationId) {
    return (
      <>
        <PageHeader
          title={t(locale, "stamps.title")}
          description={t(locale, "stamps.platformDescription")}
          locale={locale}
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
        title={t(locale, "stamps.title")}
        description={t(locale, "stamps.platformDescription")}
        locale={locale}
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
      <Suspense
        fallback={
          <PageListShell locale={locale}>
            <ListGridSkeleton locale={locale} />
          </PageListShell>
        }
      >
        <StampOrdersListGrid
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
