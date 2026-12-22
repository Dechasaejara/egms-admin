import "server-only";

import Link from "next/link";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import type { StampReturn } from "@/lib/api/types";
import {
  readCachedOrgFacilities,
  readCachedOrgProducts,
} from "@/lib/stamps/reference-lists";
import {
  listInventoryReturnsForFeature,
  listInventoryStampsForFeature,
} from "@/features/inventory/api";
import { buildStampGridLookups } from "@/lib/stamp-grid";
import { StampOpsPanel } from "@/features/stamps/components/StampOpsPanel";
import {
  InventoryListTabNav,
  inventoryListHref,
  type InventoryListView,
} from "@/features/inventory/components/InventoryListTabNav";
import { DataGrid } from "@/components/ui/DataGrid";
import { ListPagePanel, PageListShell } from "@/components/ui/PageListShell";
import { PageListTabPanel } from "@/components/ui/TabRail";
import { PageFailure } from "@/components/ui/QueryState";
import { BilingualName } from "@/components/ui/Bilingual";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canApproveStamps,
  canEnforceCompliance,
  canManageStamps,
  canOrderStamps,
} from "@/lib/auth/permissions";
import {
  parseStampListStatus,
  parseStampReturnListStatus,
  stampReturnStatusFacetOptions,
  stampStatusFacetOptions,
} from "@/features/inventory/inventory-list";
import { t, type Locale } from "@/lib/i18n";
import type { ListPaginationParams } from "@/lib/list-pagination";
import { toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import type { AuthUser } from "@/lib/api/types";

function returnStampIds(item: StampReturn) {
  return item.stampIds ?? (item.stampId ? [item.stampId] : []);
}

export async function InventoryListContent({
  locale,
  user,
  organizationId,
  pagination,
  view,
  batchId,
  status: statusParam,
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
  const stampStatus = parseStampListStatus(statusParam);
  const returnStatus = parseStampReturnListStatus(statusParam);
  const organizations = await queryStampScopeOrganizations();

  const stampsPage =
    view === "stamps"
      ? await query((sessionToken) =>
          listInventoryStampsForFeature(sessionToken, organizationId, {
            ...stampListFilters,
            ...(stampStatus ? { status: stampStatus } : {}),
            page: pagination.page,
            pageSize: pagination.pageSize,
          }),
        )
      : null;
  const returnsPage =
    view === "returns"
      ? await query((sessionToken) =>
          listInventoryReturnsForFeature(sessionToken, organizationId, {
            status: returnStatus,
            page: pagination.page,
            pageSize: pagination.pageSize,
          }),
        )
      : null;

  if (stampsPage && !stampsPage.ok) {
    return <PageFailure locale={locale} error={stampsPage.error} />;
  }
  if (returnsPage && !returnsPage.ok) {
    return <PageFailure locale={locale} error={returnsPage.error} />;
  }

  const facilitiesPromise =
    view === "stamps" || view === "returns"
      ? query((token) => readCachedOrgFacilities(token, organizationId))
      : Promise.resolve({ ok: true as const, data: [] });
  const productsPromise =
    view === "stamps"
      ? query((token) => readCachedOrgProducts(token, organizationId))
      : Promise.resolve({ ok: true as const, data: [] });
  const [facilitiesResult, productsResult] = await Promise.all([facilitiesPromise, productsPromise]);

  const stampRows = stampsPage?.ok ? stampsPage.data.data : [];
  const stampPagination = stampsPage?.ok
    ? toServerPagination(
        stampsPage.data.pageInfo,
        pagination.pageSize,
        pagination.page,
      )
    : undefined;
  const returnRows = returnsPage?.ok ? returnsPage.data.data : [];
  const returnPagination = returnsPage?.ok
    ? toServerPagination(
        returnsPage.data.pageInfo,
        pagination.pageSize,
        pagination.page,
      )
    : undefined;
  const stampCount =
    view === "stamps" && stampsPage?.ok ? stampsPage.data.pageInfo.totalItems : undefined;
  const returnCount =
    view === "returns" && returnsPage?.ok ? returnsPage.data.pageInfo.totalItems : undefined;
  const stampLookups = buildStampGridLookups({
    organizations: organizations.ok ? organizations.data : [],
    products: productsResult.ok ? productsResult.data : [],
    facilities: facilitiesResult.ok ? facilitiesResult.data : [],
  });
  const orgById = stampLookups.organizations;
  const facilityById = stampLookups.facilities;
  return (
    <PageListShell locale={locale}>
      {view === "stamps" ? (
        <p className="list-page-note">{t(locale, "inventory.factoryPrintHint")}</p>
      ) : null}
      {view === "stamps" && batchId ? (
        <p className="list-page-note" role="status">
          {t(locale, "inventory.batchFilterActive", { batch: batchId.slice(0, 8) })}{" "}
          <Link
            href={inventoryListHref("stamps", { organizationId })}
            className="ui-link"
          >
            {t(locale, "inventory.clearBatchFilter")}
          </Link>
        </p>
      ) : null}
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
              toolbar={
                <ServerListToolbar
                  locale={locale}
                  facets={[
                    {
                      value: stampStatus ?? "",
                      options: stampStatusFacetOptions(locale),
                      placeholder: t(locale, "grid.allValues"),
                      ariaLabel: t(locale, "common.status"),
                    },
                  ]}
                />
              }
              empty={
                stampStatus || batchId
                  ? t(locale, "grid.noResults")
                  : t(locale, "inventory.empty")
              }
            />
          </PageListTabPanel>
        ) : (
          <PageListTabPanel panelId="inventory-panel-returns" tabId="returns">
            <DataGrid
              locale={locale}
              features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
              serverPagination={returnPagination}
              initialPageSize={pagination.pageSize}
              exportFilename="egms-stamp-returns"
              toolbar={
                <ServerListToolbar
                  locale={locale}
                  facets={[
                    {
                      value: returnStatus ?? "",
                      options: stampReturnStatusFacetOptions(locale),
                      placeholder: t(locale, "grid.allValues"),
                      ariaLabel: t(locale, "common.status"),
                    },
                  ]}
                />
              }
              rowIds={returnRows.map((item) => returnStampIds(item)[0] ?? item.id)}
              viewHref="/inventory/{id}"
              columns={[
                { id: "stampId", label: t(locale, "inventory.stampId") },
                { id: "organization", label: t(locale, "common.organization") },
                { id: "facility", label: t(locale, "common.facility") },
                { id: "reasonCode", label: t(locale, "common.reasonCode") },
                { id: "reason", label: t(locale, "common.notes") },
                { id: "status", label: t(locale, "common.status") },
              ]}
              empty={
                returnStatus
                  ? t(locale, "grid.noResults")
                  : t(locale, "inventory.emptyReturns")
              }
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
            />
          </PageListTabPanel>
        )}
      </ListPagePanel>
    </PageListShell>
  );
}
