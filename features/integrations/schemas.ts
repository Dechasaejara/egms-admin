import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow live `lib/api/edge.ts`
 * (`GET /admin/integration-requests`), `lib/api/types.ts` (`IntegrationRequest`), // pragma: allowlist secret
 * and the `/integrations` console. The live list sends no status filter.
 */
export const INTEGRATION_LIST_PAGE_DEFAULT = 1;
export const INTEGRATION_LIST_LIMIT_DEFAULT = 20;
export const INTEGRATION_LIST_LIMIT_MAX = 100;

export const INTEGRATION_READ_PERMISSION = "factory-device:manage";

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const integrationRequestSchema = z
  .object({
    id: z.string().min(1),
    operation: optionalText,
    status: optionalText,
    correlationId: optionalText,
    idempotencyKey: optionalText,
    systemCode: optionalText,
    createdAt: optionalText,
    error: optionalNullableText,
  })
  .passthrough();

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(INTEGRATION_LIST_LIMIT_MAX).optional());

function listPaginationTransform<
  T extends { page?: number; pageSize?: number; limit?: number },
>(query: T) {
  const limit = query.limit ?? query.pageSize ?? INTEGRATION_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? INTEGRATION_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

export const listIntegrationRequestsQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export type IntegrationRequestRecord = z.infer<typeof integrationRequestSchema>;
export type ListIntegrationRequestsQuery = z.infer<
  typeof listIntegrationRequestsQuerySchema
>;

export function parseIntegrationRequest(input: unknown) {
  return integrationRequestSchema.parse(input);
}

export function safeParseIntegrationRequest(input: unknown) {
  return integrationRequestSchema.safeParse(input);
}

export function parseListIntegrationRequestsQuery(input: unknown) {
  return listIntegrationRequestsQuerySchema.parse(input);
}

export function safeParseListIntegrationRequestsQuery(input: unknown) {
  return listIntegrationRequestsQuerySchema.safeParse(input);
}

export type IntegrationsListUrlQuery = {
  page: number;
  pageSize: number;
};

export function parseIntegrationsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): IntegrationsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

