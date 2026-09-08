import "server-only";
import { apiRequest } from "@/lib/api/client";
import type { AnalyticsMetricCode, AnalyticsTrend, MetricSnapshotPoint } from "@/lib/api/types";

export function getAnalyticsMetrics(
  token: string,
  query: { metricCode: string; from: string; to: string },
) {
  return apiRequest<MetricSnapshotPoint[]>("/analytics/metrics", { token, query });
}

export function getAnalyticsTrend(
  token: string,
  metricCode: string,
  query: { from: string; to: string },
) {
  return apiRequest<AnalyticsTrend>(`/analytics/trends/${encodeURIComponent(metricCode)}`, {
    token,
    query,
  });
}

export function getAnalyticsTrendsForAdmin(
  token: string,
  metricCode: AnalyticsMetricCode,
  days = 30,
) {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - days);
  return getAnalyticsTrend(token, metricCode, {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  });
}
