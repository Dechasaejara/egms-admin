import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable in this environment. `/production` loads
 * stamps in the live affix/activate statuses used by `lib/workflow.ts`.
 */
export const PRODUCTION_LIST_PAGE_DEFAULT = 1;
export const PRODUCTION_LIST_LIMIT_DEFAULT = 20;
export const PRODUCTION_LIST_LIMIT_MAX = 100;

export const PRODUCTION_STAMP_STATUSES = ["DELIVERED", "AFFIXED"] as const;
export const PRODUCTION_STAMP_ACTIONS = ["affix", "activate"] as const;

export const productionStampStatusSchema = z.enum(PRODUCTION_STAMP_STATUSES);

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(PRODUCTION_LIST_LIMIT_MAX).optional());

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, productionStampStatusSchema.optional());

export const listProductionQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    status: optionalStatusQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? PRODUCTION_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? PRODUCTION_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ProductionStampStatusValue = z.infer<
  typeof productionStampStatusSchema
>;
export type ListProductionQuery = z.infer<typeof listProductionQuerySchema>;

export function parseListProductionQuery(input: unknown) {
  return listProductionQuerySchema.parse(input);
}

export function safeParseListProductionQuery(input: unknown) {
  return listProductionQuerySchema.safeParse(input);
}
