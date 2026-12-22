import { z } from "zod";
import { STAMP_LIST_STATUSES, STAMP_RETURN_LIST_STATUSES } from "@/features/inventory/inventory-list";
import { STAMP_ORDER_LIST_STATUSES } from "@/lib/stamp-orders-list";
import { STAMP_RETURN_REASON_CODES } from "@/lib/api/types";
import { STAMP_LIFECYCLE_RAIL } from "@/features/workflows/workflow";

/**
 * Sibling `egms-docs` was unavailable. Values follow live list helpers,
 * `lib/api/stamps.ts`, `lib/workflow.ts`, and `lib/stamp-chunk-progress.ts`.
 */
export { STAMP_RETURN_REASON_CODES };
export { STAMP_ORDER_LIST_STATUSES, STAMP_LIST_STATUSES, STAMP_RETURN_LIST_STATUSES };

export const STAMP_ORDER_RAIL_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
] as const;

export const STAMP_BATCH_LIST_STATUSES = ["APPROVED", "ISSUED"] as const;
export const STAMP_BATCH_LIST_DEFAULT_STATUS = "APPROVED" as const;

export const STAMP_TRANSITION_KINDS = [
  "allocate",
  "deliver",
  "affix",
  "activate",
  "in-market",
  "cancel",
  "quarantine",
  "release-quarantine",
  "recall",
  "seize",
  "destroy",
  "revoke",
] as const;

export const UID_JOB_STATUSES = [
  "PLANNED",
  "QUEUED",
  "RESERVED",
  "GENERATED",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export const STAMP_LIST_PAGE_DEFAULT = 1;
export const STAMP_LIST_LIMIT_DEFAULT = 20;
export const STAMP_LIST_LIMIT_MAX = 100;
export const DOT_CODE_MARK_PAGE_SIZE = 10;

export const CHUNK_STATUS_ORDER = [
  "PLANNED",
  "QUEUED",
  "RESERVED",
  "GENERATED",
  "FAILED",
  "CANCELLED",
] as const;

export { STAMP_LIFECYCLE_RAIL };

export const stampOrderListStatusSchema = z.enum(STAMP_ORDER_LIST_STATUSES);
export const stampListStatusSchema = z.enum(STAMP_LIST_STATUSES);
export const stampReturnListStatusSchema = z.enum(STAMP_RETURN_LIST_STATUSES);
export const stampBatchListStatusSchema = z.enum(STAMP_BATCH_LIST_STATUSES);
export const stampTransitionKindSchema = z.enum(STAMP_TRANSITION_KINDS);
export const uidJobStatusSchema = z.enum(UID_JOB_STATUSES);
export const stampReturnReasonCodeSchema = z.enum(STAMP_RETURN_REASON_CODES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const stampOrderSchema = z
  .object({
    id: z.string().min(1),
    organizationId: z.string().min(1),
    facilityId: optionalText,
    portId: optionalText,
    orderNumber: optionalText,
    status: optionalText,
    requestedDeliveryDate: optionalText,
    notes: optionalText,
    createdAt: optionalText,
    updatedAt: optionalText,
  })
  .passthrough();

export const stampBatchSchema = z
  .object({
    id: z.string().min(1),
    batchNumber: optionalText,
    status: optionalText,
    quantity: z.union([z.number(), z.string()]).optional(),
    issuedQuantity: z.union([z.number(), z.string()]).optional(),
    stampOrderId: optionalText,
    stampOrderItemId: optionalText,
    productId: optionalText,
    markingTypeId: optionalText,
    serializationRuleId: optionalText,
    uidGenerationBatchId: optionalText,
    createdAt: optionalText,
    expiresAt: optionalText,
  })
  .passthrough();

export const stampSchema = z
  .object({
    id: z.string().min(1),
    uid: optionalText,
    status: optionalText,
    batchId: optionalText,
    generationBatchId: optionalText,
    productId: optionalText,
    facilityId: optionalText,
    organizationId: optionalText,
    returnId: optionalText,
    activatedAt: optionalText,
    affixedAt: optionalText,
    createdAt: optionalText,
  })
  .passthrough();

export const uidBatchSchema = z
  .object({
    id: z.string().min(1),
    status: optionalText,
    stampBatchId: optionalText,
    serializationRuleId: optionalText,
    quantity: z.union([z.number(), z.string()]).optional(),
    generatedCount: z.union([z.number(), z.string()]).optional(),
    marksReady: z.union([z.number(), z.string()]).optional(),
    failureReason: optionalNullableText,
    queued: z.boolean().optional(),
    createdAt: optionalText,
  })
  .passthrough();

export const createStampOrderInputSchema = z
  .object({
    organizationId: z.string().min(1),
    facilityId: z.string().min(1).optional(),
    portId: z.string().min(1).optional(),
    requestedDeliveryDate: optionalText,
    notes: optionalText,
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          markingTypeId: z.string().min(1),
          requestedQty: z.number().positive(),
          productionLineId: z.string().min(1).optional(),
          productVariantId: z.string().min(1).optional(),
        }),
      )
      .min(1),
  })
  .refine((value) => Boolean(value.facilityId) !== Boolean(value.portId), {
    message: "Stamp order location must be a facility or a port",
  });

export const stampReasonInputSchema = z.object({
  reason: optionalText,
});

export const stampIdsTransitionInputSchema = z
  .object({
    stampIds: z.array(z.string().min(1)).min(1),
    reason: optionalText,
    productionRunId: optionalText,
  })
  .strict();

export const stampHoldInputSchema = z
  .object({
    stampIds: z.array(z.string().min(1)).min(1).optional(),
    stampBatchId: optionalText,
    reason: optionalText,
  })
  .strict();

export const createStampReturnInputSchema = z
  .object({
    stampIds: z.array(z.string().min(1)).min(1),
    organizationId: z.string().min(1),
    facilityId: optionalText,
    reasonCode: stampReturnReasonCodeSchema,
    reason: z.string().min(1),
  })
  .strict();

export const rejectStampReturnInputSchema = z
  .object({
    reason: z.string().min(1),
  })
  .strict();

const optionalStatusQuery = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => {
    if (value == null) return undefined;
    if (typeof value === "string" && value.trim() === "") return undefined;
    if (typeof value === "string") return value.trim().toUpperCase();
    return value;
  }, schema.optional());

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
}, z.coerce.number().int().min(1).max(STAMP_LIST_LIMIT_MAX).optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? STAMP_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? STAMP_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listStampOrdersQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery(stampOrderListStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform(listPaginationTransform);

export const listStampBatchesQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery(stampBatchListStatusSchema),
    stampOrderId: optionalSearchQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const paginated = listPaginationTransform(query);
    return {
      ...paginated,
      status: paginated.status ?? STAMP_BATCH_LIST_DEFAULT_STATUS,
    };
  });

export const listStampsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery(stampListStatusSchema),
    batchId: optionalSearchQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform(listPaginationTransform);

export const listStampReturnsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery(stampReturnListStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform(listPaginationTransform);

const optionalMarkPage = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return undefined;
  return parsed;
}, z.number().int().min(1).optional());

export const dotCodeQuerySchema = z
  .object({
    stamp: optionalSearchQuery,
    job: optionalSearchQuery,
    markPage: optionalMarkPage,
  })
  .transform((query) => ({
    stamp: query.stamp,
    job: query.job,
    markPage: query.markPage ?? 1,
  }));

export type StampOrderListStatusValue = z.infer<typeof stampOrderListStatusSchema>;
export type StampListStatusValue = z.infer<typeof stampListStatusSchema>;
export type StampReturnListStatusValue = z.infer<typeof stampReturnListStatusSchema>;
export type StampBatchListStatusValue = z.infer<typeof stampBatchListStatusSchema>;
export type StampTransitionKindValue = z.infer<typeof stampTransitionKindSchema>;
export type UidJobStatusValue = z.infer<typeof uidJobStatusSchema>;
export type StampOrderRecord = z.infer<typeof stampOrderSchema>;
export type StampBatchRecord = z.infer<typeof stampBatchSchema>;
export type StampRecord = z.infer<typeof stampSchema>;
export type UidBatchRecord = z.infer<typeof uidBatchSchema>;
export type CreateStampOrderInputValue = z.infer<typeof createStampOrderInputSchema>;
export type StampReasonInputValue = z.infer<typeof stampReasonInputSchema>;
export type StampIdsTransitionInputValue = z.infer<
  typeof stampIdsTransitionInputSchema
>;
export type ListStampOrdersQuery = z.infer<typeof listStampOrdersQuerySchema>;
export type ListStampBatchesQuery = z.infer<typeof listStampBatchesQuerySchema>;
export type ListStampsQuery = z.infer<typeof listStampsQuerySchema>;
export type ListStampReturnsQuery = z.infer<typeof listStampReturnsQuerySchema>;
export type DotCodeQuery = z.infer<typeof dotCodeQuerySchema>;

export function parseStampOrder(input: unknown) {
  return stampOrderSchema.parse(input);
}

export function safeParseStampOrder(input: unknown) {
  return stampOrderSchema.safeParse(input);
}

export function parseStampBatch(input: unknown) {
  return stampBatchSchema.parse(input);
}

export function safeParseStampBatch(input: unknown) {
  return stampBatchSchema.safeParse(input);
}

export function parseStamp(input: unknown) {
  return stampSchema.parse(input);
}

export function safeParseStamp(input: unknown) {
  return stampSchema.safeParse(input);
}

export function parseUidBatch(input: unknown) {
  return uidBatchSchema.parse(input);
}

export function safeParseUidBatch(input: unknown) {
  return uidBatchSchema.safeParse(input);
}

export function parseCreateStampOrderInput(input: unknown) {
  return createStampOrderInputSchema.parse(input);
}

export function safeParseCreateStampOrderInput(input: unknown) {
  return createStampOrderInputSchema.safeParse(input);
}

export function parseListStampOrdersQuery(input: unknown) {
  return listStampOrdersQuerySchema.parse(input);
}

export function safeParseListStampOrdersQuery(input: unknown) {
  return listStampOrdersQuerySchema.safeParse(input);
}

export function parseListStampBatchesQuery(input: unknown) {
  return listStampBatchesQuerySchema.parse(input);
}

export function safeParseListStampBatchesQuery(input: unknown) {
  return listStampBatchesQuerySchema.safeParse(input);
}

export function parseListStampsQuery(input: unknown) {
  return listStampsQuerySchema.parse(input);
}

export function safeParseListStampsQuery(input: unknown) {
  return listStampsQuerySchema.safeParse(input);
}

export function parseListStampReturnsQuery(input: unknown) {
  return listStampReturnsQuerySchema.parse(input);
}

export function safeParseListStampReturnsQuery(input: unknown) {
  return listStampReturnsQuerySchema.safeParse(input);
}

export function parseDotCodeQuery(input: unknown) {
  return dotCodeQuerySchema.parse(input);
}

export function safeParseDotCodeQuery(input: unknown) {
  return dotCodeQuerySchema.safeParse(input);
}

const ORDER_STATUS_SET = new Set<string>(STAMP_ORDER_LIST_STATUSES);
const STAMP_STATUS_SET = new Set<string>(STAMP_LIST_STATUSES);
const BATCH_STATUS_SET = new Set<string>(STAMP_BATCH_LIST_STATUSES);

export function parseStampOrderListStatus(
  value?: string | null,
): StampOrderListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return ORDER_STATUS_SET.has(status)
    ? (status as StampOrderListStatusValue)
    : undefined;
}

export function parseStampListStatus(
  value?: string | null,
): StampListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STAMP_STATUS_SET.has(status)
    ? (status as StampListStatusValue)
    : undefined;
}

export function parseStampBatchListStatus(
  value?: string | null,
): StampBatchListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return BATCH_STATUS_SET.has(status)
    ? (status as StampBatchListStatusValue)
    : undefined;
}
