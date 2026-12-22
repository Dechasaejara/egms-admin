import "server-only";

import { Suspense, type ReactNode } from "react";
import {
  KpiWidget,
  KpiWidgetGrid,
  type KpiWidgetTone,
} from "@dechasaejara/react";
import type { AuthUser, Organization, Paginated } from "@/lib/api/types";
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
import { NavIcon } from "@/components/layout/NavIcon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { t, type Locale } from "@/lib/i18n";
import { toServerPagination } from "@/lib/list-pagination";
import {
  parseOrganizationsListUrlQuery,
  type OrganizationsListUrlQuery,
} from "@/features/organizations/organizations-list";
import { query, type FeatureResult, type QueryResult } from "@/lib/query";

type OrganizationsListKpis = {
  total: number | null;
  active: number | null;
  suspended: number | null;
  pendingVerification: number | null;
};

type OrganizationsListPageModel = OrganizationsListGridModel & {
  kpis: OrganizationsListKpis;
};

function pageTotal(result: QueryResult<Paginated<Organization>>): number | null {
  return result.ok ? result.data.pageInfo.totalItems : null;
}

async function loadOrganizationsListModel(
  actor: AuthUser,
  urlQuery: OrganizationsListUrlQuery,
): Promise<FeatureResult<OrganizationsListPageModel>> {
  if (!canReadOrganization(actor)) return { kind: "forbidden" };

  const organizations = await query((token) =>
    listOrganizationsPage(token, {
      search: urlQuery.search,
      status: urlQuery.status,
      organizationType: urlQuery.organizationType,
      page: urlQuery.page,
      pageSize: urlQuery.pageSize,
    }),
  );
  if (!organizations.ok) {
    return { kind: "error", error: organizations.error };
  }

  const listIsUnfiltered =
    !urlQuery.search && !urlQuery.status && !urlQuery.organizationType;
  const [active, suspended, pendingVerification, registry] = await Promise.all([
    query((token) =>
      listOrganizationsPage(token, {
        page: 1,
        pageSize: 1,
        status: "ACTIVE",
      }),
    ),
    query((token) =>
      listOrganizationsPage(token, {
        page: 1,
        pageSize: 1,
        status: "SUSPENDED",
      }),
    ),
    query((token) =>
      listOrganizationsPage(token, {
        page: 1,
        pageSize: 1,
        status: "PENDING_VERIFICATION",
      }),
    ),
    listIsUnfiltered
      ? Promise.resolve(organizations)
      : query((token) =>
          listOrganizationsPage(token, {
            page: 1,
            pageSize: 1,
          }),
        ),
  ]);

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
      kpis: {
        total: pageTotal(registry),
        active: pageTotal(active),
        suspended: pageTotal(suspended),
        pendingVerification: pageTotal(pendingVerification),
      },
    },
  };
}

export type OrganizationKpiMetric = {
  id: string;
  label: string;
  value: ReactNode;
  caption: string;
  tone: KpiWidgetTone;
  icon?: ReactNode;
};

export function OrganizationKpiRow({
  locale,
  metrics,
}: {
  locale: Locale;
  metrics: OrganizationKpiMetric[];
}) {
  if (metrics.length === 0) return null;

  return (
    <KpiWidgetGrid>
      {metrics.map((metric) => (
        <KpiWidget
          key={metric.id}
          label={metric.label}
          value={
            typeof metric.value === "number"
              ? new Intl.NumberFormat(locale).format(metric.value)
              : metric.value
          }
          change={metric.caption}
          tone={metric.tone}
          icon={metric.icon}
        />
      ))}
    </KpiWidgetGrid>
  );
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

  const caption = t(locale, "orgs.kpiFromRegistry");
  const kpiMetrics = [
    model.data.kpis.total != null
      ? {
          id: "total",
          label: t(locale, "orgs.kpiTotal"),
          value: model.data.kpis.total,
          caption,
          tone: "primary" as const,
          icon: <NavIcon name="org" />,
        }
      : null,
    model.data.kpis.active != null
      ? {
          id: "active",
          label: t(locale, "orgs.kpiActive"),
          value: model.data.kpis.active,
          caption,
          tone: "success" as const,
          icon: <NavIcon name="org" />,
        }
      : null,
    model.data.kpis.suspended != null
      ? {
          id: "suspended",
          label: t(locale, "orgs.kpiSuspended"),
          value: model.data.kpis.suspended,
          caption,
          tone: "warning" as const,
          icon: <NavIcon name="org" />,
        }
      : null,
    model.data.kpis.pendingVerification != null
      ? {
          id: "pending",
          label: t(locale, "orgs.kpiPendingVerification"),
          value: model.data.kpis.pendingVerification,
          caption,
          tone: "warning" as const,
          icon: <NavIcon name="org" />,
        }
      : null,
  ].filter((metric) => metric !== null);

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
      <OrganizationKpiRow locale={locale} metrics={kpiMetrics} />
      <PageListShell className="orgs-list-grid">
        <Suspense fallback={<RouteSkeleton />}>
          <OrganizationsListGrid locale={locale} model={model.data} />
        </Suspense>
      </PageListShell>
    </>
  );
}
