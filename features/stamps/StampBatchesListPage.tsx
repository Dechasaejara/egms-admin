import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canReadUid, hasAdminSystem } from "@/lib/auth/permissions";
import { StampBatchesPageContent } from "@/features/stamps/components/StampBatchesPageContent";
import { parseStampBatchesListUrlQuery } from "@/features/stamps/list-query";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  ListGridSkeleton,
  SectionFailure,
} from "@/components/ui/QueryState";
import { UidAutoGeneratePanel } from "@/features/stamps/components/UidAutoGeneratePanel";
import { t, type Locale } from "@/lib/i18n";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";
import type { FeatureResult } from "@/lib/query";

type StampBatchesListModel = {
  organizationId?: string;
  organizationParam: string;
  page: number;
  pageSize: number;
  status: string;
  showAutoGenerate: boolean;
};

async function loadStampBatchesListModel(
  actor: AuthUser,
  token: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampBatchesListModel>> {
  if (!canReadUid(actor)) return { kind: "forbidden" };

  const urlQuery = parseStampBatchesListUrlQuery(params);
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/batches",
    params,
  );
  const organizationParam = stampListOrganizationParam(
    urlQuery.organizationId,
    organizationId,
  );

  return {
    kind: "ok",
    data: {
      organizationId,
      organizationParam,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
      status: urlQuery.status,
      showAutoGenerate: hasAdminSystem(actor),
    },
  };
}

export async function StampBatchesListPage({
  locale,
  actor,
  token,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  token: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadStampBatchesListModel(actor, token, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") return null;

  const {
    organizationId,
    organizationParam,
    page,
    pageSize,
    status,
    showAutoGenerate,
  } = model.data;
  const organizations = await queryStampScopeOrganizations();

  if (!organizationId) {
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
          user={actor}
          organizationId={organizationId}
          pagination={{ page, pageSize }}
          status={status}
        />
      </Suspense>
    </>
  );
}
