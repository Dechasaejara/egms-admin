import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { StampReturn } from "@/lib/api/types";
import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listProducts } from "@/lib/api/products";
import { listStampReturnsPage, listStampsPage } from "@/lib/api/stamps";
import { buildStampGridLookups } from "@/lib/stamp-grid";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import {
  InventoryListTabNav,
  parseInventoryListView,
} from "@/components/inventory/InventoryListTabNav";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageEmptyState, PageListShell, ListPagePanel } from "@/components/ui/PageListShell";
import { PageListTabPanel } from "@/components/ui/TabRail";
import { PageStat, PageStatGrid } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { BilingualName } from "@/components/ui/Bilingual";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canApproveStamps, canEnforceCompliance, canManageStamps, canOrderStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";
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
    status?: string;
  }>;
}) {
  const locale = await getLocale();
  const params = await searchParams;
  const batchId = params.batchId?.trim() || undefined;
  const status = params.status?.trim() || undefined;
  const { view: viewParam } = params;
  const view = parseInventoryListView(viewParam);
  const pagination = parseListPagination(params);
  const stampListFilters = {
    ...(batchId ? { batchId } : {}),
    ...(status ? { status } : {}),
  };
  const { user, token } = await requireSession();
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/inventory",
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
          title={t(locale, "inventory.title")}
          description={t(locale, "inventory.platformDescription")}
          locale={locale}
          actions={
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value=""
                alsoClear={["batchId", "page", "status"]}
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

  const stampsPageIndex = view === "stamps" ? pagination.page : 1;
  const stampsPageSize = view === "stamps" ? pagination.pageSize : 1;
  const returnsPageIndex = view === "returns" ? pagination.page : 1;
  const returnsPageSize = view === "returns" ? pagination.pageSize : 1;

  const loadFacilities = view === "stamps" || view === "returns";
  const loadProducts = view === "stamps";

  const [stampsPage, returnsPage, organizations, facilities, products] =
    await Promise.all([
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
      query((token) => listOrganizationsForScopePicker(token)),
      loadFacilities
        ? query((token) => listFacilities(token, organizationId))
        : Promise.resolve({ ok: true as const, data: [] }),
      loadProducts
        ? query((token) => listProducts(token, organizationId))
        : Promise.resolve({ ok: true as const, data: [] }),
    ]);

  if (!stampsPage.ok) {
    return <PageFailure locale={locale} error={stampsPage.error} />;
  }
  if (!returnsPage.ok) {
    return <PageFailure locale={locale} error={returnsPage.error} />;
  }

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
  const stampCountFromApi = stampsPage.data.pageInfo.totalItems;
  const returnCountFromApi = returnsPage.data.pageInfo.totalItems;
  const stampCount = stampCountFromApi;
  const returnCount = returnCountFromApi;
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
        meta={
          <span>
            {view === "returns"
              ? t(locale, "grid.recordCount", { count: returnCount })
              : t(locale, "inventory.recordCount", { count: stampCount })}
          </span>
        }
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              alsoClear={["batchId", "page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <PageListShell locale={locale}>
        <>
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
                    facilities={facilities.ok ? facilities.data : []}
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
                    rowIds={returnRows.map(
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
                    rows={returnRows.map((item) => {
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
        </>
      </PageListShell>
    </>
  );
}
