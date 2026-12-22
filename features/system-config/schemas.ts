import { z } from "zod";
import { KNOWN_SYSTEM_CONFIG_KEYS } from "@/features/system-config/system-config";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow live `lib/api/admin.ts` // pragma: allowlist secret
 * (`GET/PUT /admin/system-config`, `GET /admin/system-config/{key}`, // pragma: allowlist secret
 * `GET .../revisions`, `POST .../rollback/{version}`), `lib/system-config.ts`,
 * and `admin:system`. // pragma: allowlist secret
 */
export const SYSTEM_CONFIG_LIST_PAGE_DEFAULT = 1;
export const SYSTEM_CONFIG_LIST_LIMIT_DEFAULT = 20;
export const SYSTEM_CONFIG_LIST_LIMIT_MAX = 100;

export const SYSTEM_CONFIG_ADMIN_PERMISSION = "admin:system"; // pragma: allowlist secret

export { KNOWN_SYSTEM_CONFIG_KEYS };

const optionalText = z.string().optional();

export const systemConfigSchema = z
  .object({
    id: optionalText,
    key: z.string().min(1),
    value: z.unknown().optional(),
    environment: optionalText,
    description: optionalText,
    isSensitive: z.boolean().optional(),
    version: z.number().optional(),
    redacted: z.boolean().optional(),
  })
  .passthrough();

export const configRevisionSchema = z
  .object({
    id: optionalText,
    version: z.number(),
    value: z.unknown().optional(),
    createdAt: optionalText,
  })
  .passthrough();

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(SYSTEM_CONFIG_LIST_LIMIT_MAX).optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? SYSTEM_CONFIG_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? SYSTEM_CONFIG_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listSystemConfigQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const upsertSystemConfigInputSchema = z.object({
  key: z.string().min(1),
  value: z.unknown().optional(),
  environment: optionalText,
  description: optionalText,
  isSensitive: z.boolean().optional(),
});

export type SystemConfigRecord = z.infer<typeof systemConfigSchema>;
export type ConfigRevisionRecord = z.infer<typeof configRevisionSchema>;
export type ListSystemConfigQuery = z.infer<typeof listSystemConfigQuerySchema>;
export type UpsertSystemConfigInputValue = z.infer<
  typeof upsertSystemConfigInputSchema
>;

export function parseSystemConfig(input: unknown) {
  return systemConfigSchema.parse(input);
}

export function safeParseSystemConfig(input: unknown) {
  return systemConfigSchema.safeParse(input);
}

export function parseConfigRevision(input: unknown) {
  return configRevisionSchema.parse(input);
}

export function safeParseConfigRevision(input: unknown) {
  return configRevisionSchema.safeParse(input);
}

export function parseListSystemConfigQuery(input: unknown) {
  return listSystemConfigQuerySchema.parse(input);
}

export function safeParseListSystemConfigQuery(input: unknown) {
  return listSystemConfigQuerySchema.safeParse(input);
}

export function parseUpsertSystemConfigInput(input: unknown) {
  return upsertSystemConfigInputSchema.parse(input);
}

export function safeParseUpsertSystemConfigInput(input: unknown) {
  return upsertSystemConfigInputSchema.safeParse(input);
}

export type SystemConfigListUrlQuery = {
  page: number;
  pageSize: number;
};

export function parseSystemConfigListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): SystemConfigListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || SYSTEM_CONFIG_LIST_LIMIT_DEFAULT,
  };
}

