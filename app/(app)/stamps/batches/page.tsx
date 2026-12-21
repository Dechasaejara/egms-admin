import { Suspense } from "react";
import { StampBatchesPageContent } from "@/components/stamps/StampBatchesPageContent";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, ListGridSkeleton, SectionFailure } from "@/components/ui/QueryState";
import { UidAutoGeneratePanel } from "@/components/uid/UidAutoGeneratePanel";
import { canReadUid, hasAdminSystem } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { parseListPagination } from "@/lib/list-pagination";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function StampBatchesPage({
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
  const status = params.status?.trim() || undefined;

  if (!canReadUid(user)) {
    return <ForbiddenState locale={locale} />;
  }

  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/batches",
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
          locale={locale}
          title={t(locale, "uid.batchesTitle")}
          description={t(locale, "uid.batchesBody")}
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
  const showAutoGenerate = hasAdminSystem(user);

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "uid.batchesTitle")}
        description={t(locale, "uid.batchesBody")}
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
      {showAutoGenerate ? <UidAutoGeneratePanel locale={locale} /> : null}
      <Suspense
        fallback={
          <PageListShell locale={locale}>
            <ListGridSkeleton locale={locale} />
          </PageListShell>
        }
      >
        <StampBatchesPageContent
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
