import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { StampReturn } from "@/lib/api/types";
import { listFacilities } from "@/lib/api/facilities";
import { listProducts } from "@/lib/api/products";
import { listStampReturnsPage, listStampsPage } from "@/lib/api/stamps";
import { buildStampGridLookups } from "@/lib/stamp-grid";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import {
  InventoryListTabNav,
  type InventoryListView,
} from "@/components/inventory/InventoryListTabNav";
import { DataGrid } from "@/components/ui/DataGrid";
import { ListPagePanel, PageListShell } from "@/components/ui/PageListShell";
import { PageListTabPanel } from "@/components/ui/TabRail";
import { PageStat, PageStatGrid } from "@/components/ui/PageSection";
import { PageFailure } from "@/components/ui/QueryState";
import { BilingualName } from "@/components/ui/Bilingual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canApproveStamps,
  canEnforceCompliance,
  canManageStamps,
  canOrderStamps,
} from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import type { ListPaginationParams } from "@/lib/list-pagination";
import { toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import type { AuthUser } from "@/lib/api/types";

function returnStampIds(item: StampReturn) {
  return item.stampIds ?? (item.stampId ? [item.stampId] : []);
}

export async function StampInventoryPageContent({
  locale,
  user,
  organizationId,
  pagination,
  view,
  batchId,
  status,
  stampListFilters,
}: {
  locale: Locale;
  user: AuthUser;
  organizationId: string;
  pagination: ListPaginationParams;
  view: InventoryListView;
  batchId?: string;
  status?: string;
  stampListFilters: Record<string, string>;
}) {
  const stampsPageIndex = view === "stamps" ? pagination.page : 1;
  const stampsPageSize = view === "stamps" ? pagination.pageSize : 1;
  const returnsPageIndex = view === "returns" ? pagination.page : 1;
  const returnsPageSize = view === "returns" ? pagination.pageSize : 1;

  const [stampsPage, returnsPage, organizations] = await Promise.all([
    query((sessionToken) =>
      listStampsPage(sessionToken, organizationId, {
        ...stampListFilters,
        page: stampsPageIndex,
        pageSize: stampsPageSize,
      }),
    ),
    query((sessionToken) =>
      listStampReturnsPage(sessionToken, organizationId, {
        status,
        page: returnsPageIndex,
        pageSize: returnsPageSize,
      }),
    ),
    queryStampScopeOrganizations(),
  ]);

  if (!stampsPage.ok) {
    return <PageFailure locale={locale} error={stampsPage.error} />;
  }
  if (!returnsPage.ok) {
    return <PageFailure locale={locale} error={returnsPage.error} />;
  }

  const facilitiesResult =
    view === "stamps" || view === "returns"
      ? await query((token) => listFacilities(token, organizationId))
      : { ok: true as const, data: [] };
  const productsResult =
    view === "stamps"
      ? await query((token) => listProducts(token, organizationId))
      : { ok: true as const, data: [] };

  const stampRows = view === "stamps" ? stampsPage.data.data : [];
  const stampPagination =
    view === "stamps"
      ? toServerPagination(stampsPage.data.pageInfo, pagination.pageSize)
      : undefined;
  const returnRows = view === "returns" ? returnsPage.data.data : [];
  const returnPagination =
    view === "returns"
      ? toServerPagination(returnsPage.data.pageInfo, pagination.pageSize)
      : undefined;
  const stampCount = stampsPage.data.pageInfo.totalItems;
  const returnCount = returnsPage.data.pageInfo.totalItems;
  const stampLookups = buildStampGridLookups({
    organizations: organizations.ok ? organizations.data : [],
    products: productsResult.ok ? productsResult.data : [],
    facilities: facilitiesResult.ok ? facilitiesResult.data : [],
  });
  const orgById = stampLookups.organizations;
  const facilityById = stampLookups.facilities;

  return (
    <PageListShell locale={locale}>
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
          <PageListTabPanel panelId="inventory-panel-stamps" tabId="stamps">
            <StampOpsPanel
              locale={locale}
              stamps={stampRows}
              facilities={facilitiesResult.ok ? facilitiesResult.data : []}
              lookups={stampLookups}
              showReturn
              canManage={canManageStamps(user)}
              canApprove={canApproveStamps(user) || canEnforceCompliance(user)}
              canOrder={canOrderStamps(user)}
              serverPagination={stampPagination}
              initialPageSize={pagination.pageSize}
            />
          </PageListTabPanel>
        ) : (
          <PageListTabPanel panelId="inventory-panel-returns" tabId="returns">
            <DataGrid
              locale={locale}
              features={{ ...LIST_GRID_FEATURES, edit: false, search: false, filters: false }}
              serverPagination={returnPagination}
              initialPageSize={pagination.pageSize}
              exportFilename="egms-stamp-returns"
              rowIds={returnRows.map((item) => returnStampIds(item)[0] ?? item.id)}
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
              rows={returnRows.map((item) => {
                const stampIds = returnStampIds(item);
                const org = item.organizationId ? orgById[item.organizationId] : undefined;
                const facility = item.facilityId ? facilityById[item.facilityId] : undefined;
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
              searchValues={returnRows.map((item) =>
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
              sortValues={returnRows.map((item) => ({
                stampId: returnStampIds(item).join(" "),
                organization: orgById[item.organizationId]?.legalNameEn ?? "",
                facility: facilityById[item.facilityId ?? ""]?.nameEn ?? "",
                reasonCode: item.reasonCode ?? "",
                reason: item.reason ?? "",
                status: item.status,
              }))}
            />
          </PageListTabPanel>
        )}
      </ListPagePanel>
    </PageListShell>
  );
}
