import { z } from "zod";
import { ANALYTICS_METRIC_CODES } from "@/lib/api/types";
import {
  STAMP_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
} from "@/features/inventory/inventory-list";
import { ALL_ORGANIZATIONS } from "@/lib/organization-scope";
import { STAMP_ORDER_LIST_STATUSES } from "@/lib/stamp-orders-list";

/**
 * Sibling `egms-docs` was unavailable. Values follow the live `/` URL
 * (`organizationId`, `stampsDomain`, `stampsStatus`), `GET /dashboard/admin`,
 * `GET /analytics/trends/{metricCode}`, and stamp list `status` filters already
 * used by the overview stamp panel.
 */
export const OVERVIEW_URL_QUERY_KEYS = [
  "organizationId",
  "stampsDomain",
  "stampsStatus",
] as const;

export const OVERVIEW_STAMP_DOMAINS = ["inventory", "orders", "returns"] as const;
export type OverviewStampDomain = (typeof OVERVIEW_STAMP_DOMAINS)[number];

export const OVERVIEW_STAMP_COUNT_PAGE = 1;
export const OVERVIEW_STAMP_COUNT_LIMIT = 1;
export const OVERVIEW_HERO_TREND_DAYS = 30;
export const OVERVIEW_HERO_TREND_METRIC = ANALYTICS_METRIC_CODES[0];

export {
  ALL_ORGANIZATIONS,
  ANALYTICS_METRIC_CODES,
  STAMP_LIST_STATUSES,
  STAMP_ORDER_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
};

export const overviewStampDomainSchema = z.enum(OVERVIEW_STAMP_DOMAINS);
export const overviewInventoryStatusSchema = z.enum(STAMP_LIST_STATUSES);
export const overviewOrderStatusSchema = z.enum(STAMP_ORDER_LIST_STATUSES);
export const overviewReturnStatusSchema = z.enum(STAMP_RETURN_LIST_STATUSES);
export const overviewHeroTrendMetricSchema = z.enum(ANALYTICS_METRIC_CODES);

const optionalText = z.string().optional();

export const adminDashboardPayloadSchema = z
  .object({
    generatedAt: optionalText,
    asOf: optionalText,
    timestamp: optionalText,
    users: z.record(z.unknown()).optional(),
    organizations: z.record(z.unknown()).optional(),
    uidPolicies: z.record(z.unknown()).optional(),
    stampInventory: z.record(z.unknown()).optional(),
    uidBatches: z.record(z.unknown()).optional(),
    failedBatches: z.array(z.unknown()).optional(),
    recentUidPolicies: z.array(z.unknown()).optional(),
    auditEvents: z.record(z.unknown()).optional(),
    activeSessions: z.number().optional(),
  })
  .passthrough();

export const analyticsTrendSchema = z
  .object({
    metricCode: z.string().min(1),
    points: z.array(
      z.object({
        date: z.string().min(1),
        value: z.number(),
      }),
    ),
  })
  .passthrough();

function firstParam(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function trimOptional(value: unknown): string | undefined {
  const raw = firstParam(value);
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function parseOverviewStampDomain(
  value?: string | null,
): OverviewStampDomain {
  const raw = value?.trim().toLowerCase();
  const parsed = overviewStampDomainSchema.safeParse(raw);
  return parsed.success ? parsed.data : "inventory";
}

export function overviewStampStatuses(
  domain: OverviewStampDomain,
): readonly string[] {
  if (domain === "orders") return STAMP_ORDER_LIST_STATUSES;
  if (domain === "returns") return STAMP_RETURN_LIST_STATUSES;
  return STAMP_LIST_STATUSES;
}

export function parseOverviewStampStatus(
  domain: OverviewStampDomain,
  value?: string | null,
): string | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  if (domain === "orders") {
    return overviewOrderStatusSchema.safeParse(status).success
      ? status
      : undefined;
  }
  if (domain === "returns") {
    return overviewReturnStatusSchema.safeParse(status).success
      ? status
      : undefined;
  }
  return overviewInventoryStatusSchema.safeParse(status).success
    ? status
    : undefined;
}

export const overviewUrlQuerySchema = z
  .object({
    organizationId: z.unknown().optional(),
    stampsDomain: z.unknown().optional(),
    stampsStatus: z.unknown().optional(),
  })
  .transform((query) => {
    const stampsDomain = parseOverviewStampDomain(
      trimOptional(query.stampsDomain),
    );
    return {
      organizationId: trimOptional(query.organizationId),
      stampsDomain,
      stampsStatus: parseOverviewStampStatus(
        stampsDomain,
        trimOptional(query.stampsStatus),
      ),
    };
  });

export type OverviewUrlQuery = z.infer<typeof overviewUrlQuerySchema>;

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

export const overviewStampCountQuerySchema = z
  .object({
    organizationId: z.string().min(1),
    domain: overviewStampDomainSchema,
    status: z.string().optional(),
    page: optionalPositiveInt,
    pageSize: optionalPositiveInt,
    limit: optionalPositiveInt,
  })
  .superRefine((query, ctx) => {
    if (!query.status) return;
    const parsed = parseOverviewStampStatus(query.domain, query.status);
    if (!parsed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["status"],
        message: "Undocumented overview stamp status",
      });
    }
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? OVERVIEW_STAMP_COUNT_LIMIT;
    return {
      organizationId: query.organizationId,
      domain: query.domain,
      status: query.status
        ? parseOverviewStampStatus(query.domain, query.status)
        : undefined,
      page: query.page ?? OVERVIEW_STAMP_COUNT_PAGE,
      limit,
      pageSize: limit,
    };
  });

export type OverviewStampCountQuery = z.infer<
  typeof overviewStampCountQuerySchema
>;

export const overviewHeroTrendQuerySchema = z
  .object({
    metricCode: overviewHeroTrendMetricSchema.optional(),
    days: optionalPositiveInt,
  })
  .transform((query) => ({
    metricCode: query.metricCode ?? OVERVIEW_HERO_TREND_METRIC,
    days: query.days ?? OVERVIEW_HERO_TREND_DAYS,
  }));

export type OverviewHeroTrendQuery = z.infer<typeof overviewHeroTrendQuerySchema>;

export function parseOverviewUrlQuery(
  params: Record<string, string | string[] | undefined> = {},
): OverviewUrlQuery {
  return overviewUrlQuerySchema.parse(params);
}

export function safeParseOverviewUrlQuery(input: unknown) {
  return overviewUrlQuerySchema.safeParse(input);
}

export function parseOverviewStampCountQuery(input: unknown) {
  return overviewStampCountQuerySchema.parse(input);
}

export function safeParseOverviewStampCountQuery(input: unknown) {
  return overviewStampCountQuerySchema.safeParse(input);
}

export function parseOverviewHeroTrendQuery(input: unknown = {}) {
  return overviewHeroTrendQuerySchema.parse(input);
}

export function safeParseOverviewHeroTrendQuery(input: unknown) {
  return overviewHeroTrendQuerySchema.safeParse(input);
}

export function safeParseAdminDashboardPayload(input: unknown) {
  return adminDashboardPayloadSchema.safeParse(input);
}
