import { getMarkingTypes } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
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
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function StampOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { organizationId } = await searchParams;
  const { user } = await requireSession();
  const orgFilters = organizationId ? { organizationId } : undefined;

  const [orders, organizations, facilities, products, markingTypes] =
    await Promise.all([
      query((token) => listAllStampOrders(token, orgFilters)),
      query((token) => listOrganizations(token)),
      query((token) => listAllFacilities(token, organizationId)),
      query((token) => listAllProducts(token, organizationId)),
      query((token) => getMarkingTypes(token)),
    ]);
  if (!orders.ok) {
    return <PageFailure locale={locale} error={orders.error} />;
  }
  const orgById = new Map(
    (organizations.ok ? organizations.data : []).map((org) => [org.id, org]),
  );
  const stampOrderCreate = stampOrderCreateGrid({
    locale,
    user,
    organizations,
    facilities: facilities.ok ? facilities.data : [],
    products: products.ok ? products.data : [],
    markingTypes,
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
              value={organizationId ?? ""}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <div className="detail-list-shell">
        <DataGrid
          locale={locale}
          features={{ filters: true, selection: true, edit: false }}
          exportFilename="egms-stamp-orders"
          create={stampOrderCreate}
          rowIds={orders.data.map((order) => order.id)}
          viewHref="/stamps/orders/{id}"
          searchValues={orders.data.map((order) => {
            const org = orgById.get(order.organizationId);
            return [
              order.orderNumber,
              order.organizationId,
              org?.legalNameEn,
              org?.legalNameAm,
              order.facility?.nameEn,
              order.facility?.nameAm,
              order.facilityId,
              order.status,
            ]
              .filter(Boolean)
              .join(" ");
          })}
          columns={[
            t(locale, "common.order"),
            t(locale, "common.organization"),
            t(locale, "common.facility"),
            t(locale, "common.created"),
            t(locale, "common.status"),
          ]}
          empty={t(locale, "stamps.empty")}
          rows={orders.data.map((order) => {
            const org = orgById.get(order.organizationId);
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
                en={order.facility?.nameEn ?? order.facilityId}
                am={order.facility?.nameAm}
                locale={locale}
              />,
              formatDate(order.createdAt, locale),
              <StatusBadge key={`${order.id}-s`} status={order.status} locale={locale} />,
            ];
          })}
        />
      </div>
    </>
  );
}
