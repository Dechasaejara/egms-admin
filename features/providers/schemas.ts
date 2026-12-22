import { z } from "zod";
import { EXTERNAL_SYSTEM_TYPES } from "@/lib/api/types";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/admin.ts` (`listExternalSystems`, `upsertExternalSystem`, // pragma: allowlist secret
 * `upsertExternalCredentials`), `lib/api/types.ts` (`ExternalSystem`,
 * `EXTERNAL_SYSTEM_TYPES`), and `lib/auth/permissions.ts` (`admin:system`). // pragma: allowlist secret
 */
export const PROVIDER_LIST_PAGE_DEFAULT = 1;
export const PROVIDER_LIST_LIMIT_DEFAULT = 20;
export const PROVIDER_LIST_LIMIT_MAX = 100;
export const PROVIDER_PERMISSION = "admin:system"; // pragma: allowlist secret

export const providerTypeSchema = z.enum(EXTERNAL_SYSTEM_TYPES);

const optionalText = z.string().optional();

export const providerCredentialSchema = z
  .object({
    credentialType: optionalText,
    active: z.boolean().optional(),
    validFrom: optionalText,
    validTo: optionalText,
  })
  .passthrough();

export const providerSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    name: z.string().min(1),
    type: z.string().min(1),
    baseUrl: optionalText,
    enabled: z.boolean().optional(),
    timeoutMs: z.number().optional(),
    maxRetries: z.number().optional(),
    credentials: z.array(providerCredentialSchema).optional(),
  })
  .passthrough();

export const upsertProviderInputSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  type: providerTypeSchema,
  baseUrl: optionalText,
  enabled: z.boolean().optional(),
  timeoutMs: z.number().optional(),
  maxRetries: z.number().optional(),
});

export const upsertProviderCredentialInputSchema = z.object({
  credentialType: z.string().min(1),
  secretRef: z.string().min(1),
  active: z.boolean().optional(),
  validFrom: optionalText,
  validTo: optionalText,
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(PROVIDER_LIST_LIMIT_MAX).optional());

export const listProvidersQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? PROVIDER_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? PROVIDER_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ProviderTypeValue = z.infer<typeof providerTypeSchema>;
export type ProviderRecord = z.infer<typeof providerSchema>;
export type UpsertProviderInputValue = z.infer<typeof upsertProviderInputSchema>;
export type UpsertProviderCredentialInputValue = z.infer<
  typeof upsertProviderCredentialInputSchema
>;
export type ListProvidersQuery = z.infer<typeof listProvidersQuerySchema>;

export function parseProvider(input: unknown) {
  return providerSchema.parse(input);
}

export function safeParseProvider(input: unknown) {
  return providerSchema.safeParse(input);
}

export function parseListProvidersQuery(input: unknown) {
  return listProvidersQuerySchema.parse(input);
}

export function safeParseListProvidersQuery(input: unknown) {
  return listProvidersQuerySchema.safeParse(input);
}

export function safeParseUpsertProviderInput(input: unknown) {
  return upsertProviderInputSchema.safeParse(input);
}

export function safeParseUpsertProviderCredentialInput(input: unknown) {
  return upsertProviderCredentialInputSchema.safeParse(input);
}

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseProvidersListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ListProvidersQuery {
  const parsed = safeParseListProvidersQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
  });
  return parsed.success ? parsed.data : parseListProvidersQuery({});
}

