import { z } from "zod";
import { FEATURE_FLAG_STATUSES } from "@/lib/api/types";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow live `lib/api/admin.ts` // pragma: allowlist secret
 * (`GET/PUT /admin/feature-flags`, `POST /admin/feature-flags/{id}/status`), // pragma: allowlist secret
 * `FEATURE_FLAG_STATUSES`, and `admin:system`. // pragma: allowlist secret
 */
export const FEATURE_FLAG_LIST_PAGE_DEFAULT = 1;
export const FEATURE_FLAG_LIST_LIMIT_DEFAULT = 20;
export const FEATURE_FLAG_LIST_LIMIT_MAX = 100;

export const FEATURE_FLAG_ADMIN_PERMISSION = "admin:system"; // pragma: allowlist secret

export { FEATURE_FLAG_STATUSES };

export const featureFlagStatusSchema = z.enum(FEATURE_FLAG_STATUSES);

const optionalText = z.string().optional();

export const featureFlagSchema = z
  .object({
    id: optionalText,
    key: z.string().min(1),
    status: z.union([featureFlagStatusSchema, z.string().min(1)]),
    rolloutPercent: z.number().optional(),
    environment: optionalText,
    targetingRules: z.record(z.unknown()).nullable().optional(),
  })
  .passthrough();

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(FEATURE_FLAG_LIST_LIMIT_MAX).optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? FEATURE_FLAG_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? FEATURE_FLAG_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listFeatureFlagsQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const upsertFeatureFlagInputSchema = z.object({
  key: z.string().min(1),
  status: featureFlagStatusSchema,
  rolloutPercent: z.number().min(0).max(100).optional(),
  environment: optionalText,
  targetingRules: z.record(z.unknown()).nullable().optional(),
});

export type FeatureFlagRecord = z.infer<typeof featureFlagSchema>;
export type ListFeatureFlagsQuery = z.infer<typeof listFeatureFlagsQuerySchema>;
export type UpsertFeatureFlagInputValue = z.infer<
  typeof upsertFeatureFlagInputSchema
>;

export function parseFeatureFlag(input: unknown) {
  return featureFlagSchema.parse(input);
}

export function safeParseFeatureFlag(input: unknown) {
  return featureFlagSchema.safeParse(input);
}

export function parseListFeatureFlagsQuery(input: unknown) {
  return listFeatureFlagsQuerySchema.parse(input);
}

export function safeParseListFeatureFlagsQuery(input: unknown) {
  return listFeatureFlagsQuerySchema.safeParse(input);
}

export function parseUpsertFeatureFlagInput(input: unknown) {
  return upsertFeatureFlagInputSchema.parse(input);
}

export function safeParseUpsertFeatureFlagInput(input: unknown) {
  return upsertFeatureFlagInputSchema.safeParse(input);
}

export type FeatureFlagsListUrlQuery = {
  page: number;
  pageSize: number;
};

export function parseFeatureFlagsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): FeatureFlagsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || FEATURE_FLAG_LIST_LIMIT_DEFAULT,
  };
}

