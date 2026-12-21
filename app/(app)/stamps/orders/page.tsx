import { Suspense } from "react";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ListGridSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { StampOrdersPageContent } from "@/components/stamps/StampOrdersPageContent";
import { t } from "@/lib/i18n";
import { parseListPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { parseStampOrderListStatus } from "@/lib/stamp-orders-list";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    page?: string;
    pageSize?: string;
    status?: string;
  }>;
}) {
  const [params, { locale, session }] = await Promise.all([
    searchParams,
    loadPageBootstrap(),
  ]);
  const { user, token } = session;
  const pagination = parseListPagination(params);
  const status = parseStampOrderListStatus(params.status);
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/orders",
    params,
  );
  const organizationParam = stampListOrganizationParam(
    params.organizationId,
    organizationId,
  );

  if (!organizationId) {
    const organizations = await queryStampScopeOrganizations();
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
                value=""
                alsoClear={["page", "status"]}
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
        title={t(locale, "stamps.title")}
        description={t(locale, "stamps.platformDescription")}
        locale={locale}
        actions={
          organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={organizations.data}
              value={organizationParam}
              alsoClear={["page", "status"]}
            />
          ) : (
            <SectionFailure locale={locale} error={organizations.error} />
          )
        }
      />
      <Suspense
        fallback={
          <PageListShell locale={locale}>
            <ListGridSkeleton locale={locale} />
          </PageListShell>
        }
      >
        <StampOrdersPageContent
          locale={locale}
          user={user}
          organizationId={organizationId}
          pagination={pagination}
          status={status}
        />
      </Suspense>
    </>
  );
}
