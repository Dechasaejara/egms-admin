import { getAnalyticsTrendsForAdmin } from "@/lib/api/analytics";
import { ANALYTICS_METRIC_CODES, type AnalyticsTrend } from "@/lib/api/types";
import { normalizeTaxAnalytics } from "@/lib/tax-analytics";
import { query } from "@/lib/query";

export async function loadOverviewAnalyticsTrends(days = 30): Promise<AnalyticsTrend[]> {
  const results = await Promise.all(
    ANALYTICS_METRIC_CODES.map((metricCode) =>
      query((token) => getAnalyticsTrendsForAdmin(token, metricCode, days)),
    ),
  );
  return results.flatMap((item) => (item.ok ? [item.data] : []));
}

export function trendsFromTaxAnalyticsPayload(payload: unknown): AnalyticsTrend[] {
  return normalizeTaxAnalytics(payload);
}
