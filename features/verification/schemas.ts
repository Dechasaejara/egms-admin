import { z } from "zod";
import { parseAnalyticsDays } from "@/features/verification/verification-analytics-normalize";

export { parseAnalyticsDays };

export const VERIFICATION_ANALYTICS_DAYS_DEFAULT = 7;
export const VERIFICATION_ANALYTICS_DAYS_MIN = 1;
export const VERIFICATION_ANALYTICS_DAYS_MAX = 90;
export const VERIFICATION_ANALYTICS_DAY_OPTIONS = [7, 30, 90] as const;
export const VERIFICATION_ANALYTICS_PERMISSION = "verification:analytics" as const;
export const VERIFICATION_RISK_REDIRECT =
  "/compliance-rules?category=VERIFICATION" as const;
export const SCAN_VOLUME_MODES = ["daily", "hourly"] as const;
export const VERIFICATION_ANALYTICS_RECENT_ROW_LIMIT = 100;

export const VERIFICATION_ANALYTICS_SUMMARY_FIELDS = [
  "days",
  "totalScans",
  "uniqueUids",
  "suspiciousCount",
  "citizenReportCount",
  "channels",
  "recentPoints",
] as const;

export const VERIFICATION_ANALYTICS_PAYLOAD_ALIASES = [
  "scanCount",
  "uniqueUidCount",
  "reportCount",
  "counterfeitSuspectedCount",
  "byChannel",
  "recentScans",
  "recentLocations",
] as const;

export const SCAN_VOLUME_PAYLOAD_FIELDS = [
  "days",
  "day",
  "daily",
  "hourly",
  "byChannel",
  "byResult",
] as const;

export const VERIFICATION_SCAN_POINT_FIELDS = [
  "id",
  "scannedAt",
  "channel",
  "result",
  "latitude",
  "longitude",
  "deviceId",
  "identifier",
] as const;

export const scanVolumeModeSchema = z.enum(SCAN_VOLUME_MODES);

const optionalText = z.string().optional();
const optionalNumber = z.number().optional();

export const verificationScanPointSchema = z
  .object({
    id: z.string().min(1),
    scannedAt: optionalText,
    channel: optionalText,
    result: optionalText,
    latitude: optionalNumber,
    longitude: optionalNumber,
    deviceId: optionalText,
    identifier: optionalText,
  })
  .passthrough();

export const labeledChannelCountSchema = z.object({
  channel: z.string().min(1),
  count: z.number(),
});

export const labeledResultCountSchema = z.object({
  result: z.string().min(1),
  count: z.number(),
});

export const scanVolumeBucketSchema = z.object({
  key: z.string().min(1),
  count: z.number(),
});

export const normalizedVerificationAnalyticsSchema = z.object({
  days: z.number().int().min(VERIFICATION_ANALYTICS_DAYS_MIN).max(
    VERIFICATION_ANALYTICS_DAYS_MAX,
  ),
  totalScans: z.number(),
  uniqueUids: z.number(),
  suspiciousCount: z.number(),
  citizenReportCount: z.number(),
  channels: z.array(labeledChannelCountSchema),
  recentPoints: z.array(verificationScanPointSchema),
});

export const normalizedScanVolumeSchema = z.object({
  mode: scanVolumeModeSchema,
  day: optionalText,
  days: optionalNumber,
  buckets: z.array(scanVolumeBucketSchema),
  byChannel: z.array(labeledChannelCountSchema),
  byResult: z.array(labeledResultCountSchema),
});

export const verificationAnalyticsPayloadSchema = z
  .object({
    days: z.number().optional(),
    totalScans: z.number().optional(),
    scanCount: z.number().optional(),
    uniqueUids: z.number().optional(),
    uniqueUidCount: z.number().optional(),
    suspiciousCount: z.number().optional(),
    citizenReportCount: z.number().optional(),
    reportCount: z.number().optional(),
    channels: z
      .union([
        z.record(z.number()),
        z.array(
          z
            .object({
              channel: optionalText,
              count: z.number().optional(),
            })
            .passthrough(),
        ),
      ])
      .optional(),
    recentScans: z.array(z.unknown()).optional(),
    recentLocations: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const scanAnalyticsVolumePayloadSchema = z
  .object({
    days: z.number().optional(),
    day: optionalText,
    daily: z.array(z.unknown()).optional(),
    hourly: z.array(z.unknown()).optional(),
    byChannel: z.unknown().optional(),
    byResult: z.unknown().optional(),
  })
  .passthrough();

const optionalDaysQuery = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.union([z.string(), z.number()]).optional());

export const verificationAnalyticsQuerySchema = z
  .object({
    days: optionalDaysQuery,
  })
  .strict()
  .transform((query) => ({
    days: parseAnalyticsDays(
      query.days == null ? undefined : String(query.days),
      VERIFICATION_ANALYTICS_DAYS_DEFAULT,
    ),
  }));

const optionalDay = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim();
  return value;
}, z.string().min(1).optional());

const optionalOrganizationId = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim();
  return value;
}, z.string().min(1).optional());

export const scanAnalyticsVolumeQuerySchema = z
  .object({
    days: optionalDaysQuery,
    day: optionalDay,
    organizationId: optionalOrganizationId,
  })
  .strict()
  .transform((query) => {
    const day = query.day;
    return {
      days: day
        ? undefined
        : parseAnalyticsDays(
            query.days == null ? undefined : String(query.days),
            VERIFICATION_ANALYTICS_DAYS_DEFAULT,
          ),
      day,
      organizationId: query.organizationId,
    };
  });

export const verificationScanDetailQuerySchema = z
  .object({
    scanId: z.string().min(1),
    days: optionalDaysQuery,
  })
  .strict()
  .transform((query) => ({
    scanId: query.scanId,
    days: parseAnalyticsDays(
      query.days == null ? undefined : String(query.days),
      VERIFICATION_ANALYTICS_DAYS_DEFAULT,
    ),
  }));

export type ScanVolumeModeValue = z.infer<typeof scanVolumeModeSchema>;
export type VerificationScanPointRecord = z.infer<
  typeof verificationScanPointSchema
>;
export type NormalizedVerificationAnalyticsRecord = z.infer<
  typeof normalizedVerificationAnalyticsSchema
>;
export type NormalizedScanVolumeRecord = z.infer<
  typeof normalizedScanVolumeSchema
>;
export type VerificationAnalyticsQuery = z.infer<
  typeof verificationAnalyticsQuerySchema
>;
export type ScanAnalyticsVolumeQuery = z.infer<
  typeof scanAnalyticsVolumeQuerySchema
>;
export type VerificationScanDetailQuery = z.infer<
  typeof verificationScanDetailQuerySchema
>;

export function parseVerificationScanPoint(input: unknown) {
  return verificationScanPointSchema.parse(input);
}

export function safeParseVerificationScanPoint(input: unknown) {
  return verificationScanPointSchema.safeParse(input);
}

export function parseNormalizedVerificationAnalytics(input: unknown) {
  return normalizedVerificationAnalyticsSchema.parse(input);
}

export function safeParseNormalizedVerificationAnalytics(input: unknown) {
  return normalizedVerificationAnalyticsSchema.safeParse(input);
}

export function parseNormalizedScanVolume(input: unknown) {
  return normalizedScanVolumeSchema.parse(input);
}

export function safeParseNormalizedScanVolume(input: unknown) {
  return normalizedScanVolumeSchema.safeParse(input);
}

export function parseVerificationAnalyticsPayload(input: unknown) {
  return verificationAnalyticsPayloadSchema.parse(input);
}

export function safeParseVerificationAnalyticsPayload(input: unknown) {
  return verificationAnalyticsPayloadSchema.safeParse(input);
}

export function parseScanAnalyticsVolumePayload(input: unknown) {
  return scanAnalyticsVolumePayloadSchema.parse(input);
}

export function safeParseScanAnalyticsVolumePayload(input: unknown) {
  return scanAnalyticsVolumePayloadSchema.safeParse(input);
}

export function parseVerificationAnalyticsQuery(input: unknown) {
  return verificationAnalyticsQuerySchema.parse(input);
}

export function safeParseVerificationAnalyticsQuery(input: unknown) {
  return verificationAnalyticsQuerySchema.safeParse(input);
}

export function parseScanAnalyticsVolumeQuery(input: unknown) {
  return scanAnalyticsVolumeQuerySchema.parse(input);
}

export function safeParseScanAnalyticsVolumeQuery(input: unknown) {
  return scanAnalyticsVolumeQuerySchema.safeParse(input);
}

export function parseVerificationScanDetailQuery(input: unknown) {
  return verificationScanDetailQuerySchema.parse(input);
}

export function safeParseVerificationScanDetailQuery(input: unknown) {
  return verificationScanDetailQuerySchema.safeParse(input);
}

export function parseVerificationAnalyticsUrlQuery(
  params: Record<string, string | string[] | undefined>,
): VerificationAnalyticsQuery {
  const days = Array.isArray(params.days) ? params.days[0] : params.days;
  return parseVerificationAnalyticsQuery({ days });
}
