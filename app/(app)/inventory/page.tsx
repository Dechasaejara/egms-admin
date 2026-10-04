import type { StampReturn } from "@/lib/api/types";
import { listOrganizations } from "@/lib/api/organizations";
import { listStampsPage } from "@/lib/api/stamps";
import { listAllFacilities, listAllStampReturns, listAllStamps } from "@/lib/platform-lists";
import { StampOpsPanel } from "@/components/forms/StampOpsPanel";
import { DataGrid } from "@/components/ui/DataGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSection } from "@/components/ui/PageSection";
import { PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { canManageStamps } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import { query } from "@/lib/query";

function returnStampIds(item: StampReturn) {
  return item.stampIds ?? (item.stampId ? [item.stampId] : []);
}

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

  const [stampsPage, stampsAll, returns, facilities, organizations] = await Promise.all([
    organizationId
      ? query((token) =>
          listStampsPage(token, organizationId, {
            page: pagination.page,
            pageSize: pagination.pageSize,
          }),
        )
      : Promise.resolve(null),
    organizationId ? Promise.resolve(null) : query((token) => listAllStamps(token)),
    query((token) => listAllStampReturns(token, orgFilters)),
    query((token) => listAllFacilities(token, organizationId)),
    query((token) => listOrganizations(token)),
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
      <div className="detail-list-shell space-y-6">
        <StampOpsPanel
          locale={locale}
          stamps={stampRows}
          facilities={facilities.ok ? facilities.data : []}
          showReturn
          canManage={canManageStamps(user)}
          serverPagination={stampPagination}
          initialPageSize={pagination.pageSize}
        />
        <PageSection title={t(locale, "inventory.returns")}>
          {returns.ok ? (
            <DataGrid
              locale={locale}
              features={{ filters: true, edit: false }}
              exportFilename="egms-stamp-returns"
              rowIds={returns.data.map(
                (item) => returnStampIds(item)[0] ?? item.id,
              )}
              viewHref="/inventory/{id}"
              columns={[
                { id: "stampId", label: t(locale, "inventory.stampId") },
                { id: "reasonCode", label: t(locale, "common.reasonCode"), filterable: true },
                { id: "status", label: t(locale, "common.status"), filterable: true },
              ]}
              empty={t(locale, "inventory.emptyReturns")}
              rows={returns.data.map((item) => {
                const stampIds = returnStampIds(item);
                return [
                  <span key={`${item.id}-s`} className="font-mono">
                    {stampIds.length ? stampIds.join(", ") : item.id.slice(0, 8)}
                  </span>,
                  item.reasonCode ?? "—",
                  <StatusBadge key={`${item.id}-st`} status={item.status} locale={locale} />,
                ];
              })}
              searchValues={returns.data.map((item) =>
                [
                  item.id,
                  ...returnStampIds(item),
                  item.reasonCode,
                  item.reason,
                  item.status,
                ]
                  .filter(Boolean)
                  .join(" "),
              )}
              sortValues={returns.data.map((item) => ({
                stampId: returnStampIds(item).join(" "),
                status: item.status,
              }))}
            />
          ) : (
            <SectionFailure locale={locale} error={returns.error} />
          )}
        </PageSection>
      </div>
    </>
  );
}
