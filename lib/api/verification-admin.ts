import "server-only";

import { apiRequest } from "@/lib/api/client";
import type { ScanAnalyticsVolume, VerificationAnalytics } from "@/lib/api/types";

export function getVerificationAnalytics(token: string, days = 7) {
  return apiRequest<VerificationAnalytics>("/admin/verification-analytics", {
    token,
    query: { days },
  });
}

/** Daily (or single-day hourly) scan volume — Postgres verify rows, Addis calendar. */
export function getScanAnalyticsVolume(
  token: string,
  query: { days?: number; day?: string; organizationId?: string } = {},
) {
  return apiRequest<ScanAnalyticsVolume>("/analytics/scans", {
    token,
    query: {
      days: query.day ? undefined : (query.days ?? 7),
      day: query.day,
      organizationId: query.organizationId,
    },
  });
}
