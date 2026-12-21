import "server-only";

import { Suspense } from "react";
import type {
  AuthUser,
  Organization,
  Product,
  ReferenceItem,
} from "@/lib/api/types";
import { getMarkingTypes } from "@/lib/api/reference";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import {
  canApproveUid,
  canCreateUid,
  canReadUid,
} from "@/lib/auth/permissions";
import {
  listActiveUidPoliciesForFeature,
  listUidPoliciesForFeature,
} from "@/features/uid-policies/api";
import {
  parseUidPoliciesListUrlQuery,
  type UidPoliciesListUrlQuery,
} from "@/features/uid-policies/list-query";
import {
  UidPoliciesListGrid,
  type UidPoliciesListGridModel,
} from "@/features/uid-policies/UidPoliciesListGrid";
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
import { listAllProducts } from "@/lib/platform-lists";
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";
import {
  defaultUidPolicyValues,
  pickUidPolicy,
  sortUidPolicies,
  uidPoliciesForScope,
} from "@/lib/uid-policy";

type UidPoliciesListPageModel = UidPoliciesListGridModel & {
  organizationParam: string;
  scopedOrganizationId?: string;
  organizationsResult: QueryResult<Organization[]>;
};

async function loadUidPoliciesListModel(
  actor: AuthUser,
  urlQuery: UidPoliciesListUrlQuery,
): Promise<FeatureResult<UidPoliciesListPageModel>> {
  if (!canReadUid(actor)) return { kind: "forbidden" };

  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizationParam = await organizationScopeParam(urlQuery.organizationId);
  const allowCreate = canCreateUid(actor);

  const policiesPromise = query((token) =>
    listUidPoliciesForFeature(token, {
      status: urlQuery.status,
      organizationId: organizationId || undefined,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  const organizationsPromise = query((token) =>
    listOrganizationsForScopePicker(token),
  );
  const createLookupsPromise = allowCreate
    ? Promise.all([
        query((token) => listActiveUidPoliciesForFeature(token)),
        query((token) => getMarkingTypes(token)),
        query((token) => listAllProducts(token)),
      ])
    : null;

  const [policiesPage, organizations, createLookups] = await Promise.all([
    policiesPromise,
    organizationsPromise,
    createLookupsPromise,
  ]);

  if (!policiesPage.ok) return { kind: "error", error: policiesPage.error };

  const serverPagination = toServerPagination(
    policiesPage.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );
  const rows = sortUidPolicies(policiesPage.data.data);
  const activePolicies = createLookups?.[0];
  const markingTypes: QueryResult<ReferenceItem[]> = createLookups?.[1] ?? {
    ok: true,
    data: [],
  };
  const products: QueryResult<Product[]> = createLookups?.[2] ?? {
    ok: true,
    data: [],
  };
  const live = pickUidPolicy(
    uidPoliciesForScope(
      activePolicies?.ok ? activePolicies.data : [],
      organizationId,
    ),
  );

  return {
    kind: "ok",
    data: {
      rows,
      totalItems: serverPagination.totalItems,
      allowCreate,
      allowApprove: canApproveUid(actor),
      organizationParam,
      scopedOrganizationId: organizationId,
      organizationsResult: organizations,
      organizations,
      markingTypes,
      products,
      createValues: defaultUidPolicyValues(live),
      listQuery: {
        ...urlQuery,
        organizationId,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
    },
  };
}

export async function UidPoliciesListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const urlQuery = parseUidPoliciesListUrlQuery(params);
  const model = await loadUidPoliciesListModel(actor, urlQuery);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "uid.title")}
        description={
          model.data.scopedOrganizationId
            ? t(locale, "uid.scopeOrg")
            : t(locale, "uid.scopeDefault")
        }
        locale={locale}
        meta={
          <span>
            {t(locale, "grid.recordCount", { count: model.data.totalItems })}
          </span>
        }
        actions={
          model.data.organizationsResult.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={model.data.organizationsResult.data}
              value={model.data.organizationParam}
              includeAll
              alsoClear={["status", "page"]}
            />
          ) : (
            <SectionFailure
              locale={locale}
              error={model.data.organizationsResult.error}
            />
          )
        }
      />
      <PageListShell>
        <Suspense fallback={<RouteSkeleton />}>
          <UidPoliciesListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
