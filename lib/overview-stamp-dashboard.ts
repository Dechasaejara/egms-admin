import "server-only";

import { cache } from "react";
import { ALL_ORGS_VALUE } from "@/lib/auth-cookies";
import {
  listStampOrdersPage,
  listStampReturnsPage,
  listStampsPage,
} from "@/lib/api/stamps";
import type { PageInfo } from "@/lib/api/types";
import { ALL_ORGANIZATIONS, scopeOrganizationId } from "@/lib/organization-scope";
import {
  OVERVIEW_STAMP_ALL_ORGS_CAP,
  OVERVIEW_STAMP_DOMAINS,
  OVERVIEW_STAMP_FETCH_CONCURRENCY,
  type OverviewStampDomain,
  type OverviewStampStatusCount,
  overviewStampStatuses,
} from "@/lib/overview-stamp-dashboard-params";
import { query } from "@/lib/query";
import { getSelectedOrganizationId } from "@/lib/session";
import { loadStampScopeOrganizations } from "@/lib/stamps/scope-organizations";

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
  /** False for all-orgs aggregate — status mix would explode request count. */
  statusBreakdown: boolean;
};

export {
  OVERVIEW_STAMP_ALL_ORGS_CAP,
  OVERVIEW_STAMP_DOMAINS,
  OVERVIEW_STAMP_FETCH_CONCURRENCY,
  overviewStampListHref,
  overviewStampShare,
  overviewStampStatuses,
  parseOverviewStampDomain,
  parseOverviewStampStatus,
  type OverviewStampDomain,
  type OverviewStampStatusCount,
} from "@/lib/overview-stamp-dashboard-params";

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

async function resolveOrgIds(organizationId: string): Promise<string[]> {
  if (organizationId !== ALL_ORGANIZATIONS) return [organizationId];
  const orgs = await loadStampScopeOrganizations("");
  return orgs.map((org) => org.id).slice(0, OVERVIEW_STAMP_ALL_ORGS_CAP);
}

function emptyDomainTotals(): Record<OverviewStampDomain, number> {
  return { inventory: 0, orders: 0, returns: 0 };
}

async function loadDomainTotals(
  orgIds: readonly string[],
): Promise<Record<OverviewStampDomain, number>> {
  const jobs: CountJob[] = orgIds.flatMap((organizationId) =>
    OVERVIEW_STAMP_DOMAINS.map((domain) => ({ organizationId, domain })),
  );
  const counts = await runCountJobs(jobs);
  const totals = emptyDomainTotals();
  jobs.forEach((job, index) => {
    totals[job.domain] += counts[index] ?? 0;
  });
  return totals;
}

async function loadSingleOrgBreakdown(
  organizationId: string,
  domain: OverviewStampDomain,
): Promise<{
  rows: OverviewStampStatusCount[];
  domainTotals: Record<OverviewStampDomain, number>;
}> {
  const statuses = overviewStampStatuses(domain);
  const otherDomains = OVERVIEW_STAMP_DOMAINS.filter((item) => item !== domain);
  const jobs: CountJob[] = [
    ...statuses.map((status) => ({ organizationId, domain, status })),
    { organizationId, domain },
    ...otherDomains.map((other) => ({
      organizationId,
      domain: other,
    })),
  ];
  const counts = await runCountJobs(jobs);
  const statusCounts = statuses.map((status, index) => ({
    status,
    count: counts[index] ?? 0,
  }));
  const activeTotal = counts[statuses.length] ?? 0;
  const domainTotals = emptyDomainTotals();
  domainTotals[domain] = activeTotal;
  otherDomains.forEach((other, index) => {
    domainTotals[other] = counts[statuses.length + 1 + index] ?? 0;
  });
  return {
    rows: [...statusCounts].sort((a, b) => b.count - a.count),
    domainTotals,
  };
}

export async function loadOverviewStampDashboard(input: {
  organizationId: string;
  domain: OverviewStampDomain;
  selectedStatus?: string;
}): Promise<OverviewStampDashboardModel> {
  const orgIds = await resolveOrgIds(input.organizationId);
  const statusBreakdown = input.organizationId !== ALL_ORGANIZATIONS;
  const selectedStatus = statusBreakdown ? input.selectedStatus : undefined;

  const { rows, domainTotals } = statusBreakdown
    ? await loadSingleOrgBreakdown(input.organizationId, input.domain)
    : {
        rows: [] as OverviewStampStatusCount[],
        domainTotals: await loadDomainTotals(orgIds),
      };

  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const domainTotal = domainTotals[input.domain] ?? total;
  const activeCount = selectedStatus
    ? (rows.find((row) => row.status === selectedStatus)?.count ?? 0)
    : domainTotal;
  const denominator = domainTotal || total || 1;
  const activeShare = Math.round((activeCount / denominator) * 1000) / 10;

  return {
    organizationId: input.organizationId,
    domain: input.domain,
    selectedStatus,
    rows,
    total,
    domainTotal,
    domainTotals,
    activeShare,
    nonZeroStatuses: rows.filter((row) => row.count > 0).length,
    orgCount: orgIds.length,
    statusBreakdown,
  };
}
