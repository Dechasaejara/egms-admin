import "server-only";

import { Suspense } from "react";
import type { AuthUser, Organization } from "@/lib/api/types";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listProductsForFeature } from "@/features/catalog/api";
import {
  CatalogListGrid,
  type CatalogListGridModel,
} from "@/features/catalog/CatalogListGrid";
import { parseCatalogListUrlQuery } from "@/features/catalog/catalog-list-query";
import {
  canCreateProduct,
  canReadProduct,
  canUpdateProduct,
} from "@/lib/auth/permissions";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageEmptyState, PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type CatalogListPageModel = CatalogListGridModel & {
  organizations: QueryResult<Organization[]>;
  organizationParam: string;
  needsOrganization: boolean;
};

async function loadCatalogListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<FeatureResult<CatalogListPageModel>> {
  if (!canReadProduct(actor)) return { kind: "forbidden" };

  const urlQuery = parseCatalogListUrlQuery(params);
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);
  const organizations = await query((token) =>
    listOrganizationsForScopePicker(token),
  );

  const emptyModel: CatalogListPageModel = {
    rows: [],
    totalItems: 0,
    allowCreate: canCreateProduct(actor),
    allowManage: canUpdateProduct(actor),
    listQuery: urlQuery,
    organization: null,
    organizations,
    organizationParam,
    needsOrganization: true,
  };

  if (!organizationId) {
    return { kind: "ok", data: emptyModel };
  }

  const products = await query((token) =>
    listProductsForFeature(token, organizationId, {
      search: urlQuery.search,
      status: urlQuery.status,
      variantStatus: urlQuery.variantStatus,
      goodsCategoryId: urlQuery.goodsCategoryId,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!products.ok) {
    return { kind: "error", error: products.error };
  }

  const serverPagination = toServerPagination(
    products.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );
  const organization = organizations.ok
    ? organizations.data.find((org) => org.id === organizationId) ?? null
    : null;

  return {
    kind: "ok",
    data: {
      rows: products.data.data,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateProduct(actor),
      allowManage: canUpdateProduct(actor),
      listQuery: {
        ...urlQuery,
        organizationId,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
      organization,
      organizations,
      organizationParam,
      needsOrganization: false,
    },
  };
}

export async function CatalogListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadCatalogListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "catalog.title")}
        description={t(locale, "catalog.scopedDescription")}
        actions={
          model.data.organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={model.data.organizations.data}
              value={model.data.organizationParam}
              includeAll
            />
          ) : (
            <SectionFailure locale={locale} error={model.data.organizations.error} />
          )
        }
        meta={
          model.data.needsOrganization ? undefined : (
            <span>
              {t(locale, "grid.recordCount", {
                count: model.data.totalItems,
              })}
            </span>
          )
        }
      />
      <PageListShell>
        {model.data.needsOrganization ? (
          <PageEmptyState>{t(locale, "catalog.selectOrg")}</PageEmptyState>
        ) : (
          <Suspense fallback={<RouteSkeleton />}>
            <CatalogListGrid locale={locale} model={model.data} />
          </Suspense>
        )}
      </PageListShell>
    </>
  );
}
