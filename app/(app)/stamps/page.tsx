import { listStampOrders } from "@/lib/api/stamps";
import { SelectWorkingOrg } from "@/components/ui/SelectWorkingOrg";
import { requireOrganizationPage } from "@/lib/dal";
import { DataGrid } from "@/components/ui/DataGrid";
import { Field } from "@/components/ui/Bilingual";
import { FilterForm } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BilingualName } from "@/components/ui/Bilingual";
import { canApproveStamps, canOrderStamps } from "@/lib/auth/permissions";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function StampOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const locale = await getLocale();
  const scoped = await requireOrganizationPage();
  if (!scoped.ok) return <SelectWorkingOrg locale={locale} />;
  const { organization, session } = scoped;
  const { status } = await searchParams;
  const inbox = canApproveStamps(session.user) && !status;
  const orders = await query((token) =>
    listStampOrders(token, organization.id, {
      status: status || (inbox ? "SUBMITTED" : undefined),
    }),
  );
  if (!orders.ok) {
    return <PageFailure locale={locale} error={orders.error} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(locale, "stamps.title")}
        description={t(locale, "stamps.description", { name: organization.legalNameEn })}
        newButton={
          canOrderStamps(session.user)
            ? { href: "/stamps/new", label: t(locale, "stamps.newOrder") }
            : undefined
        }
      />
      <FilterForm locale={locale} submitLabel={t(locale, "common.filter")}>
        <Field label={t(locale, "common.status")}>
          <select className="field max-w-xs" name="status" defaultValue={status ?? ""}>
            <option value="">{t(locale, "common.all")}</option>
            {["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"].map(
              (item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ),
            )}
          </select>
        </Field>
      </FilterForm>
      {inbox && !status ? (
        <p className="text-sm text-ink-soft">{t(locale, "common.inbox")}</p>
      ) : null}
      <DataGrid
        locale={locale}
        features={{ filters: true, selection: true }}
        rowIds={orders.data.map((order) => order.id)}
        viewHref="/stamps/{id}"
        editHref="/stamps/{id}"
        columns={[
          t(locale, "common.order"),
          t(locale, "common.facility"),
          t(locale, "common.created"),
          t(locale, "common.status"),
        ]}
        empty={inbox ? t(locale, "stamps.emptyInbox") : t(locale, "stamps.empty")}
        rows={orders.data.map((order) => [
          <span key={order.id} className="font-mono">
            {order.orderNumber ?? order.id.slice(0, 8)}
          </span>,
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
  );
}
