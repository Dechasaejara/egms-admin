import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Sibling `egms-docs` was unavailable. Values follow live `lib/api/platform.ts`
 * (`GET /broadcasts`, `GET /broadcasts/options`, `GET /broadcasts/{id}`),
 * `lib/broadcast.ts`, `lib/actions/platform.ts`, and `broadcast:manage`.
 */
export const BROADCAST_LIST_PAGE_DEFAULT = 1;
export const BROADCAST_LIST_LIMIT_DEFAULT = 20;
export const BROADCAST_LIST_LIMIT_MAX = 100;

export const BROADCAST_MANAGE_PERMISSION = "broadcast:manage";

export const BROADCAST_MODES = [
  "NOTICE",
  "DEGRADED",
  "READ_ONLY",
  "MAINTENANCE",
] as const;

export const BROADCAST_AUDIENCES = [
  "PUBLIC",
  "TAXPAYER_ORGS",
  "TAX_AUTHORITY",
  "ALL_USERS",
] as const;

export const BROADCAST_OPEN_STATUSES = ["DRAFT", "SCHEDULED", "ACTIVE"] as const;

export const BROADCAST_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "ENDED",
  "CANCELLED",
] as const;

export const broadcastModeSchema = z.enum(BROADCAST_MODES);
export const broadcastAudienceSchema = z.enum(BROADCAST_AUDIENCES);
export const broadcastStatusSchema = z.enum(BROADCAST_STATUSES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const broadcastSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    message: z.string().min(1),
    mode: z.union([broadcastModeSchema, z.string().min(1)]),
    audience: z.union([broadcastAudienceSchema, z.string().min(1)]),
    status: z.union([broadcastStatusSchema, z.string().min(1)]).optional(),
    startsAt: z.string().min(1),
    endsAt: optionalNullableText,
    durationMinutes: z.number().nullable().optional(),
    cipWindowId: optionalNullableText,
    maintenanceWindowId: optionalNullableText,
    changeoverWindowId: optionalNullableText,
    organizationIds: z.array(z.string()).optional(),
    notifiedCount: z.number().optional(),
  })
  .passthrough();

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(BROADCAST_LIST_LIMIT_MAX).optional());

const optionalStatus = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, broadcastStatusSchema.optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? BROADCAST_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? BROADCAST_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listBroadcastsQuerySchema = z
  .object({
    status: optionalStatus,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const createBroadcastInputSchema = z.object({
  title: z.string().min(1),
  message: z.string().min(1),
  mode: z.string().min(1),
  audience: z.string().min(1),
  startsAt: z.string().min(1),
  endsAt: optionalText,
  durationMinutes: z.number().optional(),
  cipWindowId: optionalText,
  maintenanceWindowId: optionalText,
  organizationIds: z.array(z.string()).optional(),
  publish: z.boolean().optional(),
});

export type BroadcastRecord = z.infer<typeof broadcastSchema>;
export type ListBroadcastsQuery = z.infer<typeof listBroadcastsQuerySchema>;
export type CreateBroadcastInputValue = z.infer<typeof createBroadcastInputSchema>;
export type BroadcastStatusValue = z.infer<typeof broadcastStatusSchema>;

export function parseBroadcast(input: unknown) {
  return broadcastSchema.parse(input);
}

export function safeParseBroadcast(input: unknown) {
  return broadcastSchema.safeParse(input);
}

export function parseListBroadcastsQuery(input: unknown) {
  return listBroadcastsQuerySchema.parse(input);
}

export function safeParseListBroadcastsQuery(input: unknown) {
  return listBroadcastsQuerySchema.safeParse(input);
}

export function parseCreateBroadcastInput(input: unknown) {
  return createBroadcastInputSchema.parse(input);
}

export function safeParseCreateBroadcastInput(input: unknown) {
  return createBroadcastInputSchema.safeParse(input);
}

export type BroadcastsListUrlQuery = {
  status?: BroadcastStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(BROADCAST_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseBroadcastStatus(
  value?: string | null,
): BroadcastStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status) ? (status as BroadcastStatusValue) : undefined;
}

export function broadcastStatusFacetOptions(locale: Locale) {
  return BROADCAST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseBroadcastsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): BroadcastsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    status: parseBroadcastStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || BROADCAST_LIST_LIMIT_DEFAULT,
  };
}

