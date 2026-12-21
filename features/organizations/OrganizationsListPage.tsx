import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { listOrganizationsPage } from "@/lib/api/organizations";
import {
  canCreateOrganization,
  canReadOrganization,
  canUpdateOrganization,
} from "@/lib/auth/permissions";
import {
  OrganizationsListGrid,
  type OrganizationsListGridModel,
} from "@/features/organizations/OrganizationsListGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  parseOrganizationsListUrlQuery,
  type OrganizationsListUrlQuery,
} from "@/lib/organizations-list";
import { query, type FeatureResult } from "@/lib/query";

async function loadOrganizationsListModel(
  actor: AuthUser,
  urlQuery: OrganizationsListUrlQuery,
): Promise<FeatureResult<OrganizationsListGridModel>> {
  if (!canReadOrganization(actor)) return { kind: "forbidden" };

  const organizations = await query((token) =>
    listOrganizationsPage(token, {
      search: urlQuery.search,
      status: urlQuery.status,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!organizations.ok) {
    return { kind: "error", error: organizations.error };
  }

  const serverPagination = toServerPagination(
    organizations.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: organizations.data.data,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateOrganization(actor),
      allowManage: canUpdateOrganization(actor),
      listQuery: {
        ...urlQuery,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function OrganizationsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseOrganizationsListUrlQuery(params);
  const model = await loadOrganizationsListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "orgs.title")}
        description={t(locale, "orgs.description")}
        icon="organizations"
        meta={
          <span>
            {t(locale, "grid.recordCount", {
              count: model.data.totalItems,
            })}
          </span>
        }
      />
      <PageListShell className="orgs-list-grid">
        <Suspense fallback={<RouteSkeleton />}>
          <OrganizationsListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
