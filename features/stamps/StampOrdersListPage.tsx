import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { canReadStamps } from "@/lib/auth/permissions";
import { StampOrdersPageContent } from "@/features/stamps/components/StampOrdersPageContent";
import { parseStampOrdersListUrlQuery } from "@/features/stamps/list-query";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ForbiddenState,
  ListGridSkeleton,
  SectionFailure,
} from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { queryStampScopeOrganizations } from "@/lib/stamps/scope-organizations";
import {
  ensureStampListOrganizationScope,
  stampListOrganizationParam,
} from "@/lib/stamp-list-organization.server";
import type { FeatureResult } from "@/lib/query";

type StampOrdersListModel = {
  organizationId?: string;
  organizationParam: string;
  page: number;
  pageSize: number;
  status?: string;
};

async function loadStampOrdersListModel(
  actor: AuthUser,
  token: string,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<StampOrdersListModel>> {
  if (!canReadStamps(actor)) return { kind: "forbidden" };

  const urlQuery = parseStampOrdersListUrlQuery(params);
  const organizationId = await ensureStampListOrganizationScope(
    token,
    "/stamps/orders",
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
    },
  };
}

export async function StampOrdersListPage({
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
  const model = await loadStampOrdersListModel(actor, token, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") return null;

  const { organizationId, organizationParam, page, pageSize, status } = model.data;
  const organizations = await queryStampScopeOrganizations();

  if (!organizationId) {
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
          user={actor}
          organizationId={organizationId}
          pagination={{ page, pageSize }}
          status={status}
        />
      </Suspense>
    </>
  );
}
