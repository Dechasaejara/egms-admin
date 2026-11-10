import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { getMarkingTypes, getPorts } from "@/lib/api/reference";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { listStampOrdersPage } from "@/lib/api/stamps";
import { canOrderStamps } from "@/lib/auth/permissions";
import { stampOrderCreateGrid } from "@/components/forms/stampOrderCreateGrid";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireSession } from "@/lib/dal";
import { formatDate, formatQty } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { stampOrderMetrics } from "@/lib/stamp-grid";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";
import { query, queryPublic } from "@/lib/query";

export default async function StampOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    page?: string;
    pageSize?: string;
    status?: string;
  }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const pagination = parseListPagination(params);
  const status = params.status?.trim() || undefined;
  const { user, token } = await requireSession();
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/orders",
    params,
  );
  const organizationParam = stampListOrganizationParam(
    params.organizationId,
    organizationId,
  );

  if (!organizationId) {
    const organizations = await query((t) => listOrganizationsForScopePicker(t));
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

  const canCreateOrder = canOrderStamps(user);
  const createLookupsPromise = canCreateOrder
    ? Promise.all([
        query((token) => listFacilities(token, organizationId)),
        query((token) => listProducts(token, organizationId)),
        query((token) => getMarkingTypes(token)),
        queryPublic(() => getPorts()),
      ])
    : null;

  const [ordersPage, organizations, createLookups] = await Promise.all([
    query((sessionToken) =>
      listStampOrdersPage(sessionToken, organizationId, {
        status,
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
    ),
    query((token) => listOrganizationsForScopePicker(token)),
    createLookupsPromise ?? Promise.resolve(null),
  ]);
  if (!ordersPage.ok) {
    return <PageFailure locale={locale} error={ordersPage.error} />;
  }

  const [facilities, products, markingTypes, portsResult] = createLookups ?? [
    { ok: true as const, data: [] },
    { ok: true as const, data: [] },
    { ok: true as const, data: [] },
    { ok: true as const, data: [] },
  ];
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const ports = portsResult.ok ? portsResult.data : [];
  const portById = new Map(ports.map((port) => [port.id, port]));
  const stampOrderCreate = stampOrderCreateGrid({
    locale,
    user,
    organizations,
    facilities: facilities.ok ? facilities.data : [],
    products: products.ok ? products.data : [],
    markingTypes,
    ports,
    organizationId,
  });

  const rows = ordersPage.data.data;
  const serverPagination = toServerPagination(
    ordersPage.data.pageInfo,
    pagination.pageSize,
  );

  return (
    <>
      <PageHeader
        title={t(locale, "stamps.title")}
        description={t(locale, "stamps.platformDescription")}
        locale={locale}
        meta={
          serverPagination ? (
            <span>{t(locale, "grid.recordCount", { count: serverPagination.totalItems })}</span>
          ) : null
        }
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
      <PageListShell locale={locale}>
        <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, edit: false, search: false, filters: false }}
            serverPagination={serverPagination}
            initialPageSize={pagination.pageSize}
            exportFilename="egms-stamp-orders"
            create={stampOrderCreate}
            rowIds={rows.map((order) => order.id)}
            viewHref="/stamps/orders/{id}"
            searchValues={rows.map((order) => {
              const org = orgById.get(order.organizationId);
              const metrics = stampOrderMetrics(order);
              return [
                order.orderNumber,
                order.organizationId,
                org?.legalNameEn,
                org?.legalNameAm,
                order.facility?.nameEn,
                order.facility?.nameAm,
                order.facilityId,
                order.port?.nameEn,
                order.status,
                metrics.requestedTotal,
                metrics.lineCount,
                metrics.batchCount,
                order.requestedDeliveryDate,
              ]
                .filter(Boolean)
                .join(" ");
            })}
            sortValues={rows.map((order) => {
              const org = orgById.get(order.organizationId);
              const metrics = stampOrderMetrics(order);
              const port = order.port ?? (order.portId ? portById.get(order.portId) : undefined);
              return {
                order: order.orderNumber ?? order.id,
                organization: org?.legalNameEn ?? order.organizationId,
                location:
                  order.facility?.nameEn ??
                  port?.nameEn ??
                  order.facilityId ??
                  order.portId ??
                  "",
                lines: metrics.lineCount,
                quantity: metrics.requestedTotal,
                batches: metrics.batchCount,
                delivery: order.requestedDeliveryDate ?? "",
                created: order.createdAt ?? "",
                status: order.status ?? "",
              };
            })}
            columns={[
              { id: "order", label: t(locale, "common.order") },
              { id: "organization", label: t(locale, "common.organization"), filterable: true },
              { id: "location", label: t(locale, "stamps.location"), filterable: true },
              { id: "lines", label: t(locale, "stamps.items") },
              { id: "quantity", label: t(locale, "common.quantity"), align: "right" },
              { id: "batches", label: t(locale, "stamps.batches"), align: "right" },
              { id: "delivery", label: t(locale, "common.requestedDelivery") },
              { id: "created", label: t(locale, "common.created") },
              { id: "status", label: t(locale, "common.status"), filterable: true },
            ]}
            empty={t(locale, "stamps.empty")}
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
    </>
  );
}
