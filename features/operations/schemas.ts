import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable in this environment. Values follow
 * `lib/api/production-operations.ts`, `lib/api/types.ts` (`ProductionLineBoardRow`),
 * and the live `/operations` console.
 */
export const OPERATIONS_LIST_PAGE_DEFAULT = 1;
export const OPERATIONS_LIST_LIMIT_DEFAULT = 20;
export const OPERATIONS_LIST_LIMIT_MAX = 100;

export const LINE_SWITCH_MODES = ["IMMEDIATE", "AFTER_COUNT"] as const;
export const LINE_OPERATIONAL_STATUSES = [
  "IDLE",
  "PAUSED",
  "RUNNING",
  "STOPPING",
  "FAULT",
] as const;
export const LINE_EVENT_TYPES = ["HEARTBEAT", "FAULT", "FAULT_CLEARED"] as const;

export const lineSwitchModeSchema = z.enum(LINE_SWITCH_MODES);
export const lineOperationalStatusSchema = z.enum(LINE_OPERATIONAL_STATUSES);
export const lineEventTypeSchema = z.enum(LINE_EVENT_TYPES);

const optionalText = z.string().optional();

export const productionLineBoardRowSchema = z
  .object({
    id: optionalText,
    productionLineId: optionalText,
    nameEn: optionalText,
    nameAm: optionalText,
    operationalStatus: z.string().optional(),
    lastHeartbeatAt: z.string().nullable().optional(),
    remainingPrintable: z.union([z.string(), z.number()]).optional(),
    faultMessage: z.string().nullable().optional(),
    facility: z
      .object({
        id: optionalText,
        nameEn: optionalText,
        nameAm: optionalText,
      })
      .passthrough()
      .optional(),
    currentRun: z
      .object({
        id: optionalText,
        status: optionalText,
      })
      .passthrough()
      .nullable()
      .optional(),
    pendingSwitch: z
      .object({
        id: optionalText,
        mode: optionalText,
        status: optionalText,
        afterCount: optionalText,
      })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough();

export const startLineInputSchema = z.object({
  productId: z.string().min(1),
  productVariantId: z.string().min(1),
  stampBatchId: z.string().min(1),
  productPackagingId: optionalText,
  reason: z.string().min(1),
});

export const switchLineInputSchema = z
  .object({
    productId: z.string().min(1),
    productVariantId: z.string().min(1),
    stampBatchId: z.string().min(1),
    mode: lineSwitchModeSchema,
    afterCount: optionalText,
    reason: z.string().min(1),
  })
  .superRefine((value, ctx) => {
    if (value.mode === "AFTER_COUNT" && !value.afterCount?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["afterCount"],
        message: "afterCount is required when mode is AFTER_COUNT",
      });
    }
  });

export const cancelSwitchInputSchema = z.object({
  reason: z.string().min(1),
});

export const createBoardProductionLineInputSchema = z.object({
  facilityId: z.string().min(1),
  lineCode: z.string().min(1),
  name: z.string().min(1),
  description: optionalText,
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(OPERATIONS_LIST_LIMIT_MAX).optional());

export const listOperationsQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? OPERATIONS_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      page: query.page ?? OPERATIONS_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type LineSwitchModeValue = z.infer<typeof lineSwitchModeSchema>;
export type ListOperationsQuery = z.infer<typeof listOperationsQuerySchema>;
export type StartLineInputValue = z.infer<typeof startLineInputSchema>;
export type SwitchLineInputValue = z.infer<typeof switchLineInputSchema>;

export function parseListOperationsQuery(input: unknown) {
  return listOperationsQuerySchema.parse(input);
}

export function safeParseListOperationsQuery(input: unknown) {
  return listOperationsQuerySchema.safeParse(input);
}

export function safeParseSwitchLineInput(input: unknown) {
  return switchLineInputSchema.safeParse(input);
}

export function safeParseStartLineInput(input: unknown) {
  return startLineInputSchema.safeParse(input);
}
