import { getMarkingTypes } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
import {
  listAllFacilities,
  listAllProducts,
  listAllStampOrders,
} from "@/lib/platform-lists";
import { stampOrderCreateGrid } from "@/components/forms/stampOrderCreateGrid";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { requireSession } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function StampOrdersPage() {
  const locale = await getLocale();
  const { user } = await requireSession();
  const [orders, organizations, facilities, products, markingTypes] =
    await Promise.all([
      query((token) => listAllStampOrders(token)),
      query((token) => listOrganizations(token)),
      query((token) => listAllFacilities(token)),
      query((token) => listAllProducts(token)),
      query((token) => getMarkingTypes(token)),
    ]);
  if (!orders.ok) {
    return <PageFailure locale={locale} error={orders.error} />;
  }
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
      />
      <div className="detail-list-shell">
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true, edit: false }}
        exportFilename="egms-stamp-orders"
        create={stampOrderCreate}
        rowIds={orders.data.map((order) => order.id)}
        viewHref="/stamps/{id}"
        columns={[
          t(locale, "common.order"),
          t(locale, "common.organization"),
          t(locale, "common.facility"),
          t(locale, "common.created"),
          t(locale, "common.status"),
        ]}
        empty={t(locale, "stamps.empty")}
        rows={orders.data.map((order) => [
          <span key={order.id} className="font-mono">
            {order.orderNumber ?? order.id.slice(0, 8)}
          </span>,
          <BilingualName
            key={`${order.id}-o`}
            en={order.organizationId}
            am={undefined}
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
        ])}
      />
      </div>
    </>
  );
}
