import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Values follow the live OpenAPI: acknowledge keeps the row open for tax
 * review, and `POST .../resolve` closes it ("row becomes CLOSED").
 */
export const STAMP_RECONCILIATION_STATUSES = [
  "VARIANCE",
  "ACKNOWLEDGED",
  "CLOSED",
] as const;

export const STAMP_RECONCILIATION_VARIANCE_STATUS = "VARIANCE" as const;
export const STAMP_RECONCILIATION_CLOSED_STATUS = "CLOSED" as const;

export const STAMP_RECONCILIATION_LIST_PAGE_DEFAULT = 1;
export const STAMP_RECONCILIATION_LIST_LIMIT_DEFAULT = 20;
export const STAMP_RECONCILIATION_LIST_LIMIT_MAX = 100;

export const stampReconciliationStatusSchema = z.enum(
  STAMP_RECONCILIATION_STATUSES,
);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();
const optionalCount = z.union([z.number(), z.string()]).optional();

export const stampReconciliationSchema = z
  .object({
    id: z.string().min(1),
    organizationId: optionalText,
    status: optionalText,
    periodKey: optionalText,
    cadence: optionalText,
    declaredIssued: optionalCount,
    used: optionalCount,
    returned: optionalCount,
    destroyed: optionalCount,
    outstanding: optionalCount,
    variance: optionalCount,
    notes: optionalNullableText,
  })
  .passthrough();

export const acknowledgeReconciliationInputSchema = z.object({
  notes: optionalText,
});

export const resolveReconciliationInputSchema = z.object({
  notes: z.string().min(1),
});

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, stampReconciliationStatusSchema.optional());

const optionalSearchQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim();
  return value;
}, z.string().min(1).optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce
  .number()
  .int()
  .min(1)
  .max(STAMP_RECONCILIATION_LIST_LIMIT_MAX)
  .optional());

export const listStampReconciliationsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? STAMP_RECONCILIATION_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? STAMP_RECONCILIATION_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type StampReconciliationStatusValue = z.infer<
  typeof stampReconciliationStatusSchema
>;
export type StampReconciliationRecord = z.infer<typeof stampReconciliationSchema>;
export type AcknowledgeReconciliationInputValue = z.infer<
  typeof acknowledgeReconciliationInputSchema
>;
export type ResolveReconciliationInputValue = z.infer<
  typeof resolveReconciliationInputSchema
>;
export type ListStampReconciliationsQuery = z.infer<
  typeof listStampReconciliationsQuerySchema
>;

export function parseStampReconciliation(input: unknown) {
  return stampReconciliationSchema.parse(input);
}

export function safeParseStampReconciliation(input: unknown) {
  return stampReconciliationSchema.safeParse(input);
}

export function parseAcknowledgeReconciliationInput(input: unknown) {
  return acknowledgeReconciliationInputSchema.parse(input);
}

export function safeParseAcknowledgeReconciliationInput(input: unknown) {
  return acknowledgeReconciliationInputSchema.safeParse(input);
}

export function parseResolveReconciliationInput(input: unknown) {
  return resolveReconciliationInputSchema.parse(input);
}

export function safeParseResolveReconciliationInput(input: unknown) {
  return resolveReconciliationInputSchema.safeParse(input);
}

export function parseListStampReconciliationsQuery(input: unknown) {
  return listStampReconciliationsQuerySchema.parse(input);
}

export function safeParseListStampReconciliationsQuery(input: unknown) {
  return listStampReconciliationsQuerySchema.safeParse(input);
}

const STATUS_SET = new Set<string>(STAMP_RECONCILIATION_STATUSES);

export function parseStampReconciliationListStatus(
  value?: string | null,
): StampReconciliationStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status)
    ? (status as StampReconciliationStatusValue)
    : undefined;
}

export type StampReconciliationsListUrlQuery = {
  organizationId?: string;
  status?: StampReconciliationStatusValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function stampReconciliationStatusFacetOptions(locale: Locale) {
  return STAMP_RECONCILIATION_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseStampReconciliationsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): StampReconciliationsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status: parseStampReconciliationListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

