import "server-only";
import { apiRequest } from "@/lib/api/client";
import {
  scanAnalyticsVolumePayloadSchema,
  scanAnalyticsVolumeQuerySchema,
  verificationAnalyticsPayloadSchema,
  verificationAnalyticsQuerySchema,
  type ScanAnalyticsVolumeQuery,
  type VerificationAnalyticsQuery,
} from "@/features/verification/schemas";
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

function logVerificationParseFailure(scope: string, error: unknown) {
  console.error(`Verification ${scope} failed schema parse`, error);
}

function keepVerificationAnalytics(
  payload: VerificationAnalytics,
): VerificationAnalytics {
  const parsed = verificationAnalyticsPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    logVerificationParseFailure("analytics payload", parsed.error.flatten());
  }
  return payload;
}

function keepScanAnalyticsVolume(
  payload: ScanAnalyticsVolume,
): ScanAnalyticsVolume {
  const parsed = scanAnalyticsVolumePayloadSchema.safeParse(payload);
  if (!parsed.success) {
    logVerificationParseFailure("scan volume payload", parsed.error.flatten());
  }
  return payload;
}

export async function getVerificationAnalyticsForFeature(
  token: string,
  filters: VerificationAnalyticsQuery | Record<string, unknown> = {},
): Promise<VerificationAnalytics> {
  const query = verificationAnalyticsQuerySchema.parse(filters);
  const payload = await getVerificationAnalytics(token, query.days);
  return keepVerificationAnalytics(payload);
}

export async function getScanAnalyticsVolumeForFeature(
  token: string,
  filters: ScanAnalyticsVolumeQuery | Record<string, unknown> = {},
): Promise<ScanAnalyticsVolume> {
  const query = scanAnalyticsVolumeQuerySchema.parse(filters);
  const payload = await getScanAnalyticsVolume(token, {
    days: query.days,
    day: query.day,
    organizationId: query.organizationId,
  });
  return keepScanAnalyticsVolume(payload);
}

