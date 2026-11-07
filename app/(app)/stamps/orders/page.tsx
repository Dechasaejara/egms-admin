import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { getMarkingTypes, getPorts } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  listAllFacilities,
  listAllProducts,
  listAllStampOrders,
} from "@/lib/platform-lists";
import { stampOrderCreateGrid } from "@/components/forms/stampOrderCreateGrid";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireSession } from "@/lib/dal";
import { formatDate, formatQty, localizedLabel } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { stampOrderMetrics } from "@/lib/stamp-grid";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, queryPublic } from "@/lib/query";

export default async function StampOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const { user } = await requireSession();
  const orgFilters = organizationId ? { organizationId } : undefined;

  const [orders, organizations, facilities, products, markingTypes, portsResult] =
    await Promise.all([
      query((token) => listAllStampOrders(token, orgFilters)),
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => listAllFacilities(token, organizationId)),
      query((token) => listAllProducts(token, organizationId)),
      query((token) => getMarkingTypes(token)),
      queryPublic(() => getPorts()),
    ]);
  if (!orders.ok) {
    return <PageFailure locale={locale} error={orders.error} />;
  }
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
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          exportFilename="egms-stamp-orders"
          create={stampOrderCreate}
          rowIds={orders.data.map((order) => order.id)}
          viewHref="/stamps/orders/{id}"
          searchValues={orders.data.map((order) => {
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
          sortValues={orders.data.map((order) => {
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
          rows={orders.data.map((order) => {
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
