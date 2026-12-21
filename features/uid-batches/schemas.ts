import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable. Values follow `lib/api/uid.ts`
 * (`getUidBatch`, `generateUidBatch`, `retryUidBatch`), `lib/api/types.ts`
 * (`UidBatch`), and live generation-job statuses in `lib/uid-batch.ts` /
 * stamp job UI.
 *
 * `lib/api/uid.ts` has no GET list for `/admin/uid-batches`.
 */
export const UID_BATCH_STATUSES = [
  "QUEUED",
  "RESERVED",
  "PLANNED",
  "GENERATED",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export const UID_BATCH_LIST_PAGE_DEFAULT = 1;
export const UID_BATCH_LIST_LIMIT_DEFAULT = 20;
export const UID_BATCH_LIST_LIMIT_MAX = 100;
export const UID_BATCH_MARKS_LIMIT_DEFAULT = 10;

export const uidBatchStatusSchema = z.enum(UID_BATCH_STATUSES);

const optionalText = z.string().optional();
const uidBatchStatusFieldSchema = z.union([
  uidBatchStatusSchema,
  z.string().min(1),
]);

export const uidBatchSchema = z
  .object({
    id: z.string().min(1),
    status: uidBatchStatusFieldSchema.optional(),
    stampBatchId: optionalText,
    serializationRuleId: optionalText,
    quantity: z.number().optional(),
    generatedCount: z.number().optional(),
    marksReady: z.number().optional(),
    failureReason: z.string().nullable().optional(),
    queued: z.boolean().optional(),
    createdAt: optionalText,
  })
  .passthrough();

export const generateUidBatchInputSchema = z.object({
  stampBatchId: z.string().min(1),
  serializationRuleId: optionalText,
  quantity: z.union([z.number().positive(), z.literal("max")]).optional(),
});

export const retryUidBatchInputSchema = z.object({
  id: z.string().min(1),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(UID_BATCH_LIST_LIMIT_MAX).optional());

export const listUidBatchMarksQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? UID_BATCH_MARKS_LIMIT_DEFAULT;
    return {
      page: query.page ?? UID_BATCH_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type UidBatchStatusValue = z.infer<typeof uidBatchStatusSchema>;
export type UidBatchRecord = z.infer<typeof uidBatchSchema>;
export type GenerateUidBatchInputValue = z.infer<
  typeof generateUidBatchInputSchema
>;
export type ListUidBatchMarksQuery = z.infer<typeof listUidBatchMarksQuerySchema>;

export function parseUidBatch(input: unknown) {
  return uidBatchSchema.parse(input);
}

export function safeParseUidBatch(input: unknown) {
  return uidBatchSchema.safeParse(input);
}

export function parseGenerateUidBatchInput(input: unknown) {
  return generateUidBatchInputSchema.parse(input);
}

export function safeParseGenerateUidBatchInput(input: unknown) {
  return generateUidBatchInputSchema.safeParse(input);
}

export function parseListUidBatchMarksQuery(input: unknown) {
  return listUidBatchMarksQuerySchema.parse(input);
}

export function safeParseListUidBatchMarksQuery(input: unknown) {
  return listUidBatchMarksQuerySchema.safeParse(input);
}
