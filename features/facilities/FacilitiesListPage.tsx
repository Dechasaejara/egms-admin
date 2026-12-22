import "server-only";

import { Suspense } from "react";
import type { AuthUser } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  canCreateFacility,
  canReadFacility,
  canUpdateFacility,
} from "@/lib/auth/permissions";
import { listFacilitiesForFeature } from "@/features/facilities/api";
import {
  FacilitiesListGrid,
  type FacilitiesListGridModel,
} from "@/features/facilities/FacilitiesListGrid";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import {
  ForbiddenState,
  PageFailure,
  SectionFailure,
} from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  parseFacilitiesListUrlQuery,
  type FacilitiesListUrlQuery,
} from "@/features/facilities/facilities-list";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult } from "@/lib/query";

async function loadFacilitiesListModel(
  actor: AuthUser,
  urlQuery: FacilitiesListUrlQuery,
): Promise<
  FeatureResult<
    FacilitiesListGridModel & {
      organizationParam: string;
    }
  >
> {
  if (!canReadFacility(actor)) return { kind: "forbidden" };

  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);

  const [facilities, organizations] = await Promise.all([
    query((token) =>
      listFacilitiesForFeature(token, {
        organizationId,
        status: urlQuery.status,
        type: urlQuery.type,
        page: urlQuery.page,
        pageSize: urlQuery.pageSize,
      }),
    ),
    query((token) => listOrganizationsForScopePicker(token)),
  ]);
  if (!facilities.ok) {
    return { kind: "error", error: facilities.error };
  }

  const serverPagination = toServerPagination(
    facilities.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );

  return {
    kind: "ok",
    data: {
      rows: facilities.data.data,
      organizations,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateFacility(actor),
      allowManage: canUpdateFacility(actor),
      organizationParam,
      listQuery: {
        ...urlQuery,
        organizationId,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function FacilitiesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseFacilitiesListUrlQuery(params);
  const model = await loadFacilitiesListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "facilities.title")}
        description={t(locale, "facilities.platformDescription")}
        meta={
          <span>
            {t(locale, "grid.recordCount", {
              count: model.data.totalItems,
            })}
          </span>
        }
        actions={
          model.data.organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={model.data.organizations.data}
              value={model.data.organizationParam}
              includeAll
              alsoClear={["status", "type", "page"]}
            />
          ) : (
            <SectionFailure
              locale={locale}
              error={model.data.organizations.error}
            />
          )
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <FacilitiesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
