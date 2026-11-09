import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { StampReturn } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listStampsPage } from "@/lib/api/stamps";
import {
  listAllFacilities,
  listAllProducts,
  listAllStampReturns,
  listAllStamps,
} from "@/lib/platform-lists";
import { buildStampGridLookups } from "@/lib/stamp-grid";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import {
  InventoryListTabNav,
  parseInventoryListView,
} from "@/components/inventory/InventoryListTabNav";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell, ListPagePanel } from "@/components/ui/PageListShell";
import { PageStat, PageStatGrid } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { BilingualName } from "@/components/ui/Bilingual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps, canEnforceCompliance, canManageStamps, canOrderStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { organizationScopeParam, resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";

function returnStampIds(item: StampReturn) {
  return item.stampIds ?? (item.stampId ? [item.stampId] : []);
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    batchId?: string;
    page?: string;
    pageSize?: string;
    view?: string;
  }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const organizationId = await resolveOrganizationScope(params.organizationId);
  const organizationParam = await organizationScopeParam(params.organizationId);
  const batchId = params.batchId?.trim() || undefined;
  const { view: viewParam } = params;
  const view = parseInventoryListView(viewParam);
  const pagination = parseListPagination(params);
  const stampListFilters = batchId ? { batchId } : {};
  const { user } = await requireSession();
  const orgFilters = organizationId ? { organizationId } : undefined;

  const [stampsPage, stampsAll, returns, facilities, organizations, products] =
    await Promise.all([
      organizationId
        ? query((token) =>
            listStampsPage(token, organizationId, {
              ...stampListFilters,
              page: pagination.page,
              pageSize: pagination.pageSize,
            }),
          )
        : Promise.resolve(null),
      organizationId
        ? Promise.resolve(null)
        : query((token) =>
            listAllStamps(token).then((rows) =>
              batchId ? rows.filter((stamp) => stamp.batchId === batchId) : rows,
            ),
          ),
      query((token) => listAllStampReturns(token, orgFilters)),
      query((token) => listAllFacilities(token, organizationId)),
      query((token) => listOrganizationsForScopePicker(token)),
      query((token) => listAllProducts(token, organizationId)),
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
  const stampCount =
    organizationId && stampPagination ? stampPagination.totalItems : stampRows.length;
  const returnCount = returns.ok ? returns.data.length : 0;
  const stampLookups = buildStampGridLookups({
    organizations: organizations.ok ? organizations.data : [],
    products: products.ok ? products.data : [],
    facilities: facilities.ok ? facilities.data : [],
  });
  const orgById = stampLookups.organizations;
  const facilityById = stampLookups.facilities;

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
              includeAll
              alsoClear={["batchId"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell>
        <PageStatGrid>
          <PageStat label={t(locale, "inventory.stamps")} value={stampCount} />
          <PageStat label={t(locale, "inventory.returns")} value={returnCount} />
        </PageStatGrid>
        <ListPagePanel
          toolbar={
            <InventoryListTabNav
              locale={locale}
              view={view}
              organizationId={organizationId}
              batchId={batchId}
              stampCount={stampCount}
              returnCount={returnCount}
            />
          }
        >
          {view === "stamps" ? (
            <div role="tabpanel" id="inventory-panel-stamps">
              <StampOpsPanel
                locale={locale}
                stamps={stampRows}
                facilities={facilities.ok ? facilities.data : []}
                lookups={stampLookups}
                showReturn
                canManage={canManageStamps(user)}
                canApprove={canApproveStamps(user) || canEnforceCompliance(user)}
                canOrder={canOrderStamps(user)}
                serverPagination={stampPagination}
                initialPageSize={pagination.pageSize}
              />
            </div>
          ) : (
            <div role="tabpanel" id="inventory-panel-returns">
              {returns.ok ? (
                <DataGrid
                  locale={locale}
                  features={{ ...LIST_GRID_FEATURES, edit: false }}
                  exportFilename="egms-stamp-returns"
                  rowIds={returns.data.map(
                    (item) => returnStampIds(item)[0] ?? item.id,
                  )}
                  viewHref="/inventory/{id}"
                  columns={[
                    { id: "stampId", label: t(locale, "inventory.stampId") },
                    { id: "organization", label: t(locale, "common.organization") },
                    { id: "facility", label: t(locale, "common.facility") },
                    { id: "reasonCode", label: t(locale, "common.reasonCode"), filterable: true },
                    { id: "reason", label: t(locale, "common.notes") },
                    { id: "status", label: t(locale, "common.status"), filterable: true },
                  ]}
                  empty={t(locale, "inventory.emptyReturns")}
                  rows={returns.data.map((item) => {
                    const stampIds = returnStampIds(item);
                    const org = item.organizationId
                      ? orgById[item.organizationId]
                      : undefined;
                    const facility = item.facilityId
                      ? facilityById[item.facilityId]
                      : undefined;
                    return [
                      <span key={`${item.id}-s`} className="font-mono">
                        {stampIds.length ? stampIds.join(", ") : item.id.slice(0, 8)}
                      </span>,
                      item.organizationId ? (
                        org ? (
                          <BilingualName
                            key={`${item.id}-org`}
                            en={org.legalNameEn}
                            am={org.legalNameAm}
                            locale={locale}
                          />
                        ) : (
                          <span key={`${item.id}-org`} className="font-mono">
                            {item.organizationId.slice(0, 8)}
                          </span>
                        )
                      ) : (
                        "—"
                      ),
                      item.facilityId ? (
                        facility ? (
                          <BilingualName
                            key={`${item.id}-facility`}
                            en={facility.nameEn}
                            am={facility.nameAm}
                            locale={locale}
                          />
                        ) : (
                          <span key={`${item.id}-facility`} className="font-mono">
                            {item.facilityId.slice(0, 8)}
                          </span>
                        )
                      ) : (
                        "—"
                      ),
                      item.reasonCode ?? "—",
                      item.reason ?? "—",
                      <StatusBadge key={`${item.id}-st`} status={item.status} locale={locale} />,
                    ];
                  })}
                  searchValues={returns.data.map((item) =>
                    [
                      item.id,
                      ...returnStampIds(item),
                      item.organizationId,
                      orgById[item.organizationId]?.legalNameEn,
                      orgById[item.organizationId]?.legalNameAm,
                      item.facilityId,
                      item.facilityId ? facilityById[item.facilityId]?.nameEn : undefined,
                      item.reasonCode,
                      item.reason,
                      item.status,
                    ]
                      .filter(Boolean)
                      .join(" "),
                  )}
                  sortValues={returns.data.map((item) => ({
                    stampId: returnStampIds(item).join(" "),
                    organization: orgById[item.organizationId]?.legalNameEn ?? "",
                    facility: facilityById[item.facilityId ?? ""]?.nameEn ?? "",
                    reasonCode: item.reasonCode ?? "",
                    reason: item.reason ?? "",
                    status: item.status,
                  }))}
                />
              ) : (
                <SectionFailure locale={locale} error={returns.error} />
              )}
            </div>
          )}
        </ListPagePanel>
      </PageListShell>
    </>
  );
}
