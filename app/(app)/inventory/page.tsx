import { Suspense } from "react";
import { StampInventoryPageContent } from "@/components/stamps/StampInventoryPageContent";
import {
  parseInventoryListView,
} from "@/components/inventory/InventoryListTabNav";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListGridSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { t } from "@/lib/i18n";
import {
  parseStampListStatus,
  parseStampReturnListStatus,
} from "@/lib/inventory-list";
import { parseListPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import {
  ensureInventoryListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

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
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user, token } = session;
  const batchId = params.batchId?.trim() || undefined;
  const view = parseInventoryListView(params.view);
  const status =
    view === "returns"
      ? parseStampReturnListStatus(params.status)
      : parseStampListStatus(params.status);
  const pagination = parseListPagination(params);
  const stampListFilters = {
    ...(batchId ? { batchId } : {}),
    ...(status ? { status } : {}),
  };

  const organizationId = await ensureInventoryListOrganizationScope(token, params);
  const organizationParam = stampListOrganizationParam(
    params.organizationId,
    organizationId,
  );

  if (!organizationId) {
    const organizations = await queryStampScopeOrganizations();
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

  const organizations = await queryStampScopeOrganizations();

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
              alsoClear={["batchId", "page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <Suspense
        key={`${view}:${pagination.page}:${pagination.pageSize}:${batchId ?? ""}:${status ?? ""}:${organizationId}`}
        fallback={
          <PageListShell locale={locale}>
            <ListGridSkeleton locale={locale} />
          </PageListShell>
        }
      >
        <StampInventoryPageContent
          locale={locale}
          user={user}
          organizationId={organizationId}
          pagination={pagination}
          view={view}
          batchId={batchId}
          status={status}
          stampListFilters={stampListFilters}
        />
      </Suspense>
    </>
  );
}
