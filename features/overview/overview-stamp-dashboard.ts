import "server-only";

import { cache } from "react";
import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import { loadAdminDashboard } from "@/lib/admin-dashboard-query";
import {
  listStampOrdersPage,
  listStampReturnsPage,
  listStampsPage,
} from "@/lib/api/stamps";
import type { PageInfo } from "@/lib/api/types";
import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";
import {
  OVERVIEW_STAMP_DOMAINS,
  OVERVIEW_STAMP_FETCH_CONCURRENCY,
  OVERVIEW_STAMP_ORG_MAX_JOBS,
  type OverviewStampDomain,
  type OverviewStampStatusCount,
  overviewStampRowsFromAdminInventory,
} from "@/features/overview/overview-stamp-dashboard-params";
import { query } from "@/lib/query";
import { getSelectedOrganizationId } from "@/lib/session";

export type OverviewStampDashboardModel = {
  /** Scoped org id, or {@link ALL_ORGANIZATIONS} for the aggregate view. */
  organizationId: string;
  domain: OverviewStampDomain;
  selectedStatus?: string;
  rows: OverviewStampStatusCount[];
  /** Sum of per-status counts (may differ slightly from unfiltered total). */
  total: number;
  /** Unfiltered list total for the active domain. */
  domainTotal: number;
  domainTotals: Record<OverviewStampDomain, number>;
  activeShare: number;
  nonZeroStatuses: number;
  orgCount: number;
  /** False when national orders/returns (no aggregate API) — domain CTAs only. */
  statusBreakdown: boolean;
};

export {
  OVERVIEW_STAMP_DOMAINS,
  OVERVIEW_STAMP_FETCH_CONCURRENCY,
  OVERVIEW_STAMP_ORG_MAX_JOBS,
  overviewStampListHref,
  overviewStampOrgJobCount,
  overviewStampRowsFromAdminInventory,
  overviewStampShare,
  overviewStampStatuses,
  parseOverviewStampDomain,
  parseOverviewStampStatus,
  type OverviewStampDomain,
  type OverviewStampStatusCount,
} from "@/features/overview/overview-stamp-dashboard-params";

function paramValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function totalFromPageInfo(pageInfo: PageInfo | undefined, rows: unknown[]) {
  if (typeof pageInfo?.totalItems === "number" && Number.isFinite(pageInfo.totalItems)) {
    return Math.max(0, pageInfo.totalItems);
  }
  return Array.isArray(rows) ? rows.length : 0;
}

async function mapPool<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(Math.max(1, concurrency), items.length) },
    async () => {
      while (cursor < items.length) {
        const index = cursor;
        cursor += 1;
        results[index] = await fn(items[index]!, index);
      }
    },
  );
  await Promise.all(workers);
  return results;
}

async function listPage(
  organizationId: string,
  domain: OverviewStampDomain,
  status?: string,
) {
  return query(async (token) => {
    if (domain === "orders") {
      return listStampOrdersPage(token, organizationId, {
        status,
        page: 1,
        pageSize: 1,
      });
    }
    if (domain === "returns") {
      return listStampReturnsPage(token, organizationId, {
        status,
        page: 1,
        pageSize: 1,
      });
    }
    return listStampsPage(token, organizationId, {
      status,
      page: 1,
      pageSize: 1,
    });
  });
}

async function countForOrg(
  organizationId: string,
  domain: OverviewStampDomain,
  status?: string,
): Promise<number> {
  const result = await listPage(organizationId, domain, status);
  if (!result.ok) return 0;
  return totalFromPageInfo(result.data.pageInfo, result.data.data);
}

type CountJob = {
  organizationId: string;
  domain: OverviewStampDomain;
  status?: string;
};

async function runCountJobs(jobs: readonly CountJob[]): Promise<number[]> {
  if (jobs.length > OVERVIEW_STAMP_ORG_MAX_JOBS) {
    throw new Error(
      `Overview stamp fan-out exceeded cap (${jobs.length} > ${OVERVIEW_STAMP_ORG_MAX_JOBS})`,
    );
  }
  return mapPool(jobs, OVERVIEW_STAMP_FETCH_CONCURRENCY, (job) =>
    countForOrg(job.organizationId, job.domain, job.status),
  );
}

/**
 * Soft org resolve for Overview — URL → cookie → all organizations.
 * Does not redirect; does not soft-pick the first org.
 */
export const resolveOverviewStampOrganizationId = cache(
  async (
    searchParams: Record<string, string | string[] | undefined>,
  ): Promise<string> => {
    const raw = paramValue(searchParams.organizationId)?.trim();
    if (raw && raw !== ALL_ORGANIZATIONS) {
      const scoped = scopeOrganizationId(raw);
      if (scoped) return scoped;
    }
    if (raw === ALL_ORGANIZATIONS) return ALL_ORGANIZATIONS;

    const stored = await getSelectedOrganizationId();
    if (stored && stored !== ALL_ORGS_VALUE) {
      const scoped = scopeOrganizationId(stored);
      if (scoped) return scoped;
    }

    return ALL_ORGANIZATIONS;
  },
);

function emptyDomainTotals(): Record<OverviewStampDomain, number> {
  return { inventory: 0, orders: 0, returns: 0 };
}

async function loadOrgScopedModel(input: {
  organizationId: string;
  domain: OverviewStampDomain;
  selectedStatus?: string;
}): Promise<OverviewStampDashboardModel> {
  const jobs: CountJob[] = OVERVIEW_STAMP_DOMAINS.map((domain) => ({
    organizationId: input.organizationId,
    domain,
  }));
  if (input.selectedStatus) {
    jobs.push({
      organizationId: input.organizationId,
      domain: input.domain,
      status: input.selectedStatus,
    });
  }

  const counts = await runCountJobs(jobs);
  const domainTotals = emptyDomainTotals();
  OVERVIEW_STAMP_DOMAINS.forEach((domain, index) => {
    domainTotals[domain] = counts[index] ?? 0;
  });

  const domainTotal = domainTotals[input.domain] ?? 0;
  const rows: OverviewStampStatusCount[] = input.selectedStatus
    ? [
        {
          status: input.selectedStatus,
          count: counts[OVERVIEW_STAMP_DOMAINS.length] ?? 0,
        },
      ]
    : [];

  const activeCount = input.selectedStatus ? (rows[0]?.count ?? 0) : domainTotal;
  const denominator = domainTotal || 1;
  const activeShare = Math.round((activeCount / denominator) * 1000) / 10;

  return {
    organizationId: input.organizationId,
    domain: input.domain,
    selectedStatus: input.selectedStatus,
    rows,
    total: rows.reduce((sum, row) => sum + row.count, 0),
    domainTotal,
    domainTotals,
    activeShare,
    nonZeroStatuses: rows.filter((row) => row.count > 0).length,
    orgCount: 1,
    statusBreakdown: true,
  };
}

async function loadNationalModel(input: {
  domain: OverviewStampDomain;
  selectedStatus?: string;
}): Promise<OverviewStampDashboardModel> {
  const dashboard = await loadAdminDashboard();
  const inventoryRows = dashboard.ok
    ? overviewStampRowsFromAdminInventory(dashboard.data)
    : [];
  const inventoryTotal = inventoryRows.reduce((sum, row) => sum + row.count, 0);
  const domainTotals = emptyDomainTotals();
  domainTotals.inventory = inventoryTotal;

  if (input.domain !== "inventory") {
    return {
      organizationId: ALL_ORGANIZATIONS,
      domain: input.domain,
      selectedStatus: undefined,
      rows: [],
      total: 0,
      domainTotal: 0,
      domainTotals,
      activeShare: 0,
      nonZeroStatuses: 0,
      orgCount: 0,
      statusBreakdown: false,
    };
  }

  const selectedStatus = input.selectedStatus;
  const rows = selectedStatus
    ? inventoryRows.filter((row) => row.status === selectedStatus)
    : inventoryRows;
  const domainTotal = inventoryTotal;
  const activeCount = selectedStatus
    ? (rows[0]?.count ?? 0)
    : domainTotal;
  const denominator = domainTotal || 1;
  const activeShare = Math.round((activeCount / denominator) * 1000) / 10;

  return {
    organizationId: ALL_ORGANIZATIONS,
    domain: "inventory",
    selectedStatus,
    rows,
    total: inventoryRows.reduce((sum, row) => sum + row.count, 0),
    domainTotal,
    domainTotals,
    activeShare,
    nonZeroStatuses: inventoryRows.filter((row) => row.count > 0).length,
    orgCount: 0,
    statusBreakdown: true,
  };
}

export async function loadOverviewStampDashboard(input: {
  organizationId: string;
  domain: OverviewStampDomain;
  selectedStatus?: string;
}): Promise<OverviewStampDashboardModel> {
  if (input.organizationId === ALL_ORGANIZATIONS) {
    return loadNationalModel({
      domain: input.domain,
      selectedStatus: input.selectedStatus,
    });
  }

  return loadOrgScopedModel({
    organizationId: input.organizationId,
    domain: input.domain,
    selectedStatus: input.selectedStatus,
  });
}
