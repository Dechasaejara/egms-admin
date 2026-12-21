import "server-only";

import { loadAdminDashboard } from "@/lib/admin-dashboard-query";
import { getAnalyticsTrendsForAdmin } from "@/lib/api/analytics";
import { getAdminDashboard } from "@/lib/api/dashboard";
import {
  listStampOrdersPage,
  listStampReturnsPage,
  listStampsPage,
} from "@/lib/api/stamps";
import type {
  AdminDashboardPayload,
  AnalyticsTrend,
  Paginated,
  Stamp,
  StampOrder,
  StampReturn,
} from "@/lib/api/types";
import {
  adminDashboardPayloadSchema,
  analyticsTrendSchema,
  overviewHeroTrendQuerySchema,
  overviewStampCountQuerySchema,
  type OverviewHeroTrendQuery,
  type OverviewStampCountQuery,
} from "@/features/overview/schemas";

function logOverviewParseFailure(scope: string, error: unknown) {
  console.error(`Overview ${scope} failed schema parse`, error);
}

function keepDashboard(
  payload: AdminDashboardPayload,
): AdminDashboardPayload {
  const parsed = adminDashboardPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    logOverviewParseFailure("dashboard", parsed.error.flatten());
  }
  return payload;
}

function keepTrend(trend: AnalyticsTrend): AnalyticsTrend {
  const parsed = analyticsTrendSchema.safeParse(trend);
  if (!parsed.success) {
    logOverviewParseFailure("hero trend", parsed.error.flatten());
  }
  return trend;
}

export async function loadAdminDashboardForFeature() {
  const result = await loadAdminDashboard();
  if (result.ok) {
    return { ...result, data: keepDashboard(result.data) };
  }
  return result;
}

export async function getAdminDashboardForFeature(token: string) {
  return keepDashboard(await getAdminDashboard(token));
}

export async function getOverviewHeroTrendForFeature(
  token: string,
  filters: OverviewHeroTrendQuery | Record<string, unknown> = {},
): Promise<AnalyticsTrend> {
  const query = overviewHeroTrendQuerySchema.parse(filters);
  return keepTrend(
    await getAnalyticsTrendsForAdmin(token, query.metricCode, query.days),
  );
}

export async function listOverviewStampCountsForFeature(
  token: string,
  filters: OverviewStampCountQuery | Record<string, unknown>,
): Promise<Paginated<Stamp | StampOrder | StampReturn>> {
  const query = overviewStampCountQuerySchema.parse(filters);
  const pageFilters = {
    status: query.status,
    page: query.page,
    pageSize: query.limit,
  };
  if (query.domain === "orders") {
    return listStampOrdersPage(token, query.organizationId, pageFilters);
  }
  if (query.domain === "returns") {
    return listStampReturnsPage(token, query.organizationId, pageFilters);
  }
  return listStampsPage(token, query.organizationId, pageFilters);
}

export {
  getAdminDashboard,
  getAnalyticsTrendsForAdmin,
  listStampOrdersPage,
  listStampReturnsPage,
  listStampsPage,
  loadAdminDashboard,
};
