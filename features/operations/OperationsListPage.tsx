import "server-only";

import Link from "next/link";
import { Suspense } from "react";
import type { AuthUser, Organization } from "@/lib/api/types";
import {
  canCreateProductionLine,
  canReadProductionBoard,
} from "@/lib/auth/permissions";
import {
  listOperationsBoardForFeature,
  listOperationsFacilitiesForFeature,
  listOrganizationsForScopePicker,
} from "@/features/operations/api";
import {
  OperationsListGrid,
  type OperationsListGridModel,
} from "@/features/operations/OperationsListGrid";
import {
  parseListOperationsQuery,
  safeParseListOperationsQuery,
} from "@/features/operations/schemas";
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
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function loadOperationsListModel(
  actor: AuthUser,
  params: Record<string, string | string[] | undefined>,
): Promise<
  FeatureResult<
    OperationsListGridModel & {
      organizations: QueryResult<Organization[]>;
      organizationId?: string;
    }
  >
> {
  if (!canReadProductionBoard(actor)) return { kind: "forbidden" };

  const parsedQuery = safeParseListOperationsQuery({
    organizationId: one(params.organizationId),
    page: one(params.page),
    pageSize: one(params.pageSize),
    limit: one(params.limit),
  });
  const urlQuery = parsedQuery.success
    ? parsedQuery.data
    : parseListOperationsQuery({});
  const organizationId = await resolveOrganizationScope(urlQuery.organizationId);
  const organizations = await query((token) =>
    listOrganizationsForScopePicker(token),
  );

  if (!organizationId) {
    return {
      kind: "ok",
      data: {
        rows: [],
        totalItems: 0,
        allowCreate: false,
        facilities: [],
        listQuery: { ...urlQuery, organizationId },
        organizations,
        organizationId,
      },
    };
  }

  const [board, facilities] = await Promise.all([
    query((token) =>
      listOperationsBoardForFeature(token, organizationId, urlQuery),
    ),
    query((token) => listOperationsFacilitiesForFeature(token, organizationId)),
  ]);
  if (!board.ok) return { kind: "error", error: board.error };

  const serverPagination = toServerPagination(
    board.data.pageInfo,
    urlQuery.pageSize,
    urlQuery.page,
  );
  const activeFacilities = (facilities.ok ? facilities.data : []).filter(
    (facility) => !facility.status || facility.status === "ACTIVE",
  );

  return {
    kind: "ok",
    data: {
      rows: board.data.data,
      totalItems: serverPagination.totalItems,
      allowCreate: canCreateProductionLine(actor),
      facilities: activeFacilities,
      listQuery: {
        ...urlQuery,
        organizationId,
        page: serverPagination.page,
        pageSize: serverPagination.pageSize,
      },
      organizations,
      organizationId,
    },
  };
}

export async function OperationsListPage({
  locale,
  actor,
  params,
}: {
  locale: Locale;
  actor: AuthUser;
  params: Record<string, string | string[] | undefined>;
}) {
  const model = await loadOperationsListModel(actor, params);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.operationsTitle")}
        description={t(locale, "ops.operationsBody")}
        meta={
          model.data.organizationId ? (
            <span>
              {t(locale, "grid.recordCount", {
                count: model.data.totalItems,
              })}
            </span>
          ) : undefined
        }
        actions={
          model.data.organizations.ok ? (
            <OrganizationScopeFilter
              locale={locale}
              organizations={model.data.organizations.data}
              value={model.data.organizationId ?? ""}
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
        {!model.data.organizationId ? (
          <p className="ui-section-desc">{t(locale, "ops.selectOrg")}</p>
        ) : null}
        {model.data.organizationId ? (
          <p className="list-page-note">
            {t(locale, "ops.operationsFactoryHint")}{" "}
            <Link href="/devices" className="ui-link">
              {t(locale, "ops.factoryMonitorLink")}
            </Link>
            .
          </p>
        ) : null}
        <Suspense fallback={<RouteSkeleton />}>
          <OperationsListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
