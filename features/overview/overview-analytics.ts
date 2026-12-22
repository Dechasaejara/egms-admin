import { cache } from "react";
import { getAnalyticsTrendsForAdmin } from "@/lib/api/analytics";
import {
  ANALYTICS_METRIC_CODES,
  type AnalyticsMetricCode,
  type AnalyticsTrend,
} from "@/lib/api/types";
import { normalizeTaxAnalytics } from "@/lib/tax-analytics";
import { query } from "@/lib/query";

/** Home hero chart — one trend call, not the full metric catalog. */
export const OVERVIEW_HERO_TREND_METRIC: AnalyticsMetricCode =
  ANALYTICS_METRIC_CODES[0];

async function loadOverviewHeroTrendImpl(
  days = 30,
): Promise<AnalyticsTrend | null> {
  const result = await query((token) =>
    getAnalyticsTrendsForAdmin(token, OVERVIEW_HERO_TREND_METRIC, days),
  );
  return result.ok ? result.data : null;
}

export const loadOverviewHeroTrend = cache(loadOverviewHeroTrendImpl);

async function loadOverviewAnalyticsTrendsImpl(days = 30): Promise<AnalyticsTrend[]> {
  const results = await Promise.all(
    ANALYTICS_METRIC_CODES.map((metricCode) =>
      query((token) => getAnalyticsTrendsForAdmin(token, metricCode, days)),
    ),
  );
  return results.flatMap((item) => (item.ok ? [item.data] : []));
}

export const loadOverviewAnalyticsTrends = cache(loadOverviewAnalyticsTrendsImpl);

export function trendsFromTaxAnalyticsPayload(payload: unknown): AnalyticsTrend[] {
  return normalizeTaxAnalytics(payload);
}
