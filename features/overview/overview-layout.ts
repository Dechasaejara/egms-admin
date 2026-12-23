import type { AdminDashboardExtras } from "@/lib/admin-dashboard"; // pragma: allowlist secret
import type { DashboardMetric, DashboardModel, DashboardSeries } from "@/lib/dashboard";
import {
  overviewStampListHref,
  overviewStampRowsFromAdminInventory, // pragma: allowlist secret
  overviewStampShare,
  type OverviewStampDomain,
} from "@/features/overview/overview-stamp-dashboard-params";
import type { AdminDashboardPayload } from "@/lib/api/types"; // pragma: allowlist secret

export type OverviewStampOperation = {
  domain: OverviewStampDomain;
  count: number;
  share: number;
  href: string;
};

export type OverviewLayoutModel = {
  hero?: DashboardMetric;
  miniMetrics: DashboardMetric[];
  remainingMetrics: DashboardMetric[];
  stampOperations: OverviewStampOperation[];
  stampOperationsTotal: number;
  series: DashboardSeries[];
  healthStatus?: string;
  healthItems: DashboardModel["healthItems"];
  extras: AdminDashboardExtras; // pragma: allowlist secret
  showRegistry: boolean;
  showSystemStatus: boolean;
};

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, value);
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Math.max(0, Number(value));
  }
  return null;
}

function sumRecordCounts(value: unknown): number {
  if (!value || typeof value !== "object" || Array.isArray(value)) return 0;
  let total = 0;
  for (const raw of Object.values(value as Record<string, unknown>)) {
    const nested = asFiniteNumber(raw);
    if (nested !== null) {
      total += nested;
      continue;
    }
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const key of ["count", "value", "total", "quantity"]) {
        const counted = asFiniteNumber((raw as Record<string, unknown>)[key]);
        if (counted !== null) {
          total += counted;
          break;
        }
      }
    }
  }
  return total;
}

function metricMatches(metric: DashboardMetric, pattern: RegExp) {
  return pattern.test(metric.key) || pattern.test(metric.id);
}

function metricTotal(metrics: DashboardMetric[], pattern: RegExp) {
  return metrics
    .filter((metric) => metricMatches(metric, pattern))
    .reduce((sum, metric) => sum + Math.max(0, metric.value), 0);
}

function metricTotalByHref(
  metrics: DashboardMetric[],
  hrefTest: (href: string) => boolean,
) {
  return metrics
    .filter((metric) => Boolean(metric.href) && hrefTest(metric.href!))
    .reduce((sum, metric) => sum + Math.max(0, metric.value), 0);
}

export function stampOperationsFromDashboard(
  payload: AdminDashboardPayload, // pragma: allowlist secret
  metrics: DashboardMetric[],
  organizationId = "all",
): OverviewStampOperation[] {
  const inventoryFromRows = overviewStampRowsFromAdminInventory(payload).reduce( // pragma: allowlist secret
    (sum, row) => sum + row.count,
    0,
  );
  const inventory =
    inventoryFromRows ||
    metricTotal(metrics, /stamp.?inventory|(^|[.\/_-])inventory([.\/_-]|$)|^stamps$/i) ||
    metricTotalByHref(
      metrics,
      (href) => href.startsWith("/inventory") && !href.includes("view=returns"),
    ) ||
    sumRecordCounts(payload.stampInventory);

  const orders =
    metricTotal(metrics, /stamp.?order/i) ||
    metricTotalByHref(metrics, (href) => href.includes("/stamps/orders")) ||
    asFiniteNumber(payload.stampOrders) ||
    sumRecordCounts(payload.stampOrders) ||
    0;

  const returns =
    metricTotal(metrics, /stamp.?return|inventory.?exception/i) ||
    metricTotalByHref(metrics, (href) => href.includes("view=returns")) ||
    asFiniteNumber(payload.stampReturns) ||
    sumRecordCounts(payload.stampReturns) ||
    0;

  const domainTotals: Record<OverviewStampDomain, number> = {
    inventory,
    orders,
    returns,
  };
  const total = inventory + orders + returns;

  return (["inventory", "orders", "returns"] as const).map((domain) => ({
    domain,
    count: domainTotals[domain],
    share: overviewStampShare(domainTotals[domain], total),
    href: overviewStampListHref({ organizationId, domain }),
  }));
}

export function stampOperationsFromDomainTotals(
  domainTotals: Record<OverviewStampDomain, number>,
  organizationId: string,
): OverviewStampOperation[] {
  const total =
    domainTotals.inventory + domainTotals.orders + domainTotals.returns;
  return (["inventory", "orders", "returns"] as const).map((domain) => ({
    domain,
    count: domainTotals[domain] ?? 0,
    share: overviewStampShare(domainTotals[domain] ?? 0, total),
    href: overviewStampListHref({ organizationId, domain }),
  }));
}

export function stampOperationsTotal(operations: OverviewStampOperation[]) {
  return operations.reduce((sum, row) => sum + row.count, 0);
}

/** Prefer live ops; if a candidate is empty while fallback has counts, keep fallback. */
export function preferLiveStampOperations(
  preferred: OverviewStampOperation[],
  fallback: OverviewStampOperation[],
) {
  if (stampOperationsTotal(preferred) > 0) return preferred;
  if (stampOperationsTotal(fallback) > 0) return fallback;
  return preferred;
}

export function buildOverviewLayout({
  model,
  extras,
  stampOperations,
}: {
  model: DashboardModel;
  extras: AdminDashboardExtras; // pragma: allowlist secret
  stampOperations: OverviewStampOperation[];
}): OverviewLayoutModel {
  const ordered = [
    ...model.metrics.filter((metric) => metric.queue),
    ...model.metrics.filter((metric) => !metric.queue),
  ];
  const hero = ordered[0];
  const miniMetrics = ordered.slice(1, 5);
  const remainingMetrics = ordered.slice(5);
  return {
    hero,
    miniMetrics,
    remainingMetrics,
    stampOperations,
    stampOperationsTotal: stampOperationsTotal(stampOperations),
    series: model.series,
    healthStatus: model.healthStatus,
    healthItems: model.healthItems,
    extras,
    showRegistry:
      (extras.recentUidPolicies?.length ?? 0) > 0 ||
      (extras.failedBatches?.length ?? 0) > 0,
    showSystemStatus: Boolean(model.healthStatus) || model.healthItems.length > 0,
  };
}
