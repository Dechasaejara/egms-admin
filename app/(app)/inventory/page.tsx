import type { StampReturn } from "@/lib/api/types";
import { getMarkingTypes } from "@/lib/api/reference";
import { listOrganizations } from "@/lib/api/organizations";
import { listStampsPage } from "@/lib/api/stamps";
import {
  listAllFacilities,
  listAllProducts,
  listAllStampReturns,
  listAllStamps,
} from "@/lib/platform-lists";
import { stampOrderCreateGrid } from "@/components/forms/stampOrderCreateGrid";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canManageStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ organizationId?: string; page?: string; pageSize?: string }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const { organizationId } = params;
  const pagination = parseListPagination(params);
  const { user } = await requireSession();
  const orgFilters = organizationId ? { organizationId } : undefined;

  const [stampsPage, stampsAll, returns, facilities, organizations, products, markingTypes] =
    await Promise.all([
      organizationId
        ? query((token) =>
            listStampsPage(token, organizationId, {
              page: pagination.page,
              pageSize: pagination.pageSize,
            }),
          )
        : Promise.resolve(null),
      organizationId
        ? Promise.resolve(null)
        : query((token) => listAllStamps(token)),
      query((token) => listAllStampReturns(token, orgFilters)),
      query((token) => listAllFacilities(token, organizationId)),
      query((token) => listOrganizations(token)),
      query((token) => listAllProducts(token, organizationId)),
      query((token) => getMarkingTypes(token)),
    ]);

  if (stampsPage && !stampsPage.ok) {
    return <PageFailure locale={locale} error={stampsPage.error} />;
  }
  if (stampsAll && !stampsAll.ok) {
    return <PageFailure locale={locale} error={stampsAll.error} />;
  }

  const stampRows = organizationId
    ? (stampsPage?.ok ? stampsPage.data.data.slice(0, pagination.pageSize) : [])
    : (stampsAll?.ok ? stampsAll.data : []);
  const stampPagination =
    organizationId && stampsPage?.ok
      ? toServerPagination(stampsPage.data.pageInfo, pagination.pageSize)
      : undefined;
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
        title={t(locale, "inventory.title")}
        description={t(locale, "inventory.platformDescription")}
        locale={locale}
        meta={
          <span className="text-sm text-ink-soft">
            {organizationId && stampPagination
              ? t(locale, "inventory.recordCount", {
                  count: stampPagination.totalItems,
                })
              : t(locale, "inventory.recordCount", { count: stampRows.length })}
          </span>
        }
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
      <StampOpsPanel
        locale={locale}
        stamps={stampRows}
        facilities={facilities.ok ? facilities.data : []}
        showReturn
        canManage={canManageStamps(user)}
        create={stampOrderCreate}
        serverPagination={stampPagination}
        initialPageSize={pagination.pageSize}
      />
      <section className="space-y-3">
        <h2 className="font-semibold">{t(locale, "inventory.returns")}</h2>
        {returns.ok ? (
          returns.data.length ? (
            <ul className="card">
              {returns.data.map((item: StampReturn) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-4 py-3 text-sm last:border-b-0"
                >
                  <span className="font-mono">
                    {(item.stampIds ?? (item.stampId ? [item.stampId] : [])).join(", ") ||
                      item.id}
                  </span>
                  <StatusBadge status={item.status} locale={locale} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="card card-ledger px-4 py-8 text-center text-sm text-ink-soft">
              {t(locale, "inventory.empty")}
            </p>
          )
        ) : (
          <SectionFailure locale={locale} error={returns.error} />
        )}
      </section>
    </>
  );
}
