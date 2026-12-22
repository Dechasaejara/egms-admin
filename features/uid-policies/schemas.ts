import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Component types and request DTOs follow live OpenAPI (`UidComponentDto`,
 * `CreateUidPolicyDto`, `PreviewUidPolicyDto`, `GenerateUidBatchDto`).
 * Policy lifecycle statuses are not enumerated in OpenAPI and follow
 * `lib/api/uid.ts` (`UID_LIST_STATUSES`) and `lib/workflow.ts`.
 */
export const UID_POLICY_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "RETIRED",
] as const;

export const UID_COMPONENT_TYPES = [
  "FIXED_TEXT",
  "ORGANIZATION_CODE",
  "PRODUCT_CODE",
  "MARKING_TYPE_CODE",
  "FACILITY_CODE",
  "DATE",
  "SEQUENCE",
  "CHECK_DIGIT",
] as const;

export const UID_POLICY_LIST_PAGE_DEFAULT = 1;
export const UID_POLICY_LIST_LIMIT_DEFAULT = 20;
export const UID_POLICY_LIST_LIMIT_MAX = 100;

export const uidPolicyStatusSchema = z.enum(UID_POLICY_STATUSES);
export const uidComponentTypeSchema = z.enum(UID_COMPONENT_TYPES);

const optionalText = z.string().optional();
const uidPolicyStatusFieldSchema = z.union([
  uidPolicyStatusSchema,
  z.string().min(1),
]);
const uidComponentTypeFieldSchema = z.union([
  uidComponentTypeSchema,
  z.string().min(1),
]);

export const uidComponentSchema = z
  .object({
    position: z.number(),
    type: uidComponentTypeFieldSchema,
    literalValue: optionalText,
    sequenceKey: optionalText,
    width: z.number().optional(),
    dateFormat: optionalText,
    paddingCharacter: optionalText,
    checksumAlgorithm: optionalText,
  })
  .passthrough();

export const uidPolicySchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: optionalText,
    status: uidPolicyStatusFieldSchema.optional(),
    template: optionalText,
    validationRegex: optionalText,
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    priority: z.number().optional(),
    organizationId: optionalText,
    productId: optionalText,
    markingTypeId: optionalText,
    components: z.array(uidComponentSchema).optional(),
    approvedAt: optionalText,
    createdAt: optionalText,
    updatedAt: optionalText,
  })
  .passthrough();

export const uidComponentInputSchema = z
  .object({
    position: z.number(),
    type: uidComponentTypeSchema,
    literalValue: optionalText,
    sequenceKey: optionalText,
    width: z.number().optional(),
    dateFormat: optionalText,
    paddingCharacter: optionalText,
    checksumAlgorithm: optionalText,
  })
  .strict();

export const createUidPolicyInputSchema = z
  .object({
    code: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: z.string().min(1),
    template: z.string().min(1),
    components: z.array(uidComponentInputSchema).min(1),
    organizationId: optionalText,
    productId: optionalText,
    markingTypeId: optionalText,
    priority: z.number().optional(),
    validationRegex: optionalText,
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
  })
  .strict();

export const previewUidPolicyInputSchema = z
  .object({
    organizationCode: z.string().min(1),
    productCode: z.string().min(1),
    facilityCode: z.string().min(1),
    markingTypeCode: z.string().min(1),
    count: z.number().int().min(1).optional(),
  })
  .strict();

export const generateUidBatchInputSchema = z
  .object({
    stampBatchId: z.string().min(1),
    serializationRuleId: optionalText,
    quantity: z.union([z.number().int().min(1), z.literal("max")]).optional(),
  })
  .strict();

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, uidPolicyStatusSchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(UID_POLICY_LIST_LIMIT_MAX).optional());

const optionalOrganizationId = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}, z.string().min(1).optional());

export const listUidPoliciesQuerySchema = z
  .object({
    status: optionalStatusQuery,
    organizationId: optionalOrganizationId,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? UID_POLICY_LIST_LIMIT_DEFAULT;
    return {
      status: query.status,
      organizationId: query.organizationId,
      page: query.page ?? UID_POLICY_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type UidPolicyStatusValue = z.infer<typeof uidPolicyStatusSchema>;
export type UidComponentTypeValue = z.infer<typeof uidComponentTypeSchema>;
export type UidComponentRecord = z.infer<typeof uidComponentSchema>;
export type UidPolicyRecord = z.infer<typeof uidPolicySchema>;
export type CreateUidPolicyInputValue = z.infer<typeof createUidPolicyInputSchema>;
export type PreviewUidPolicyInputValue = z.infer<typeof previewUidPolicyInputSchema>;
export type ListUidPoliciesQuery = z.infer<typeof listUidPoliciesQuerySchema>;

export function parseUidPolicy(input: unknown) {
  return uidPolicySchema.parse(input);
}

export function safeParseUidPolicy(input: unknown) {
  return uidPolicySchema.safeParse(input);
}

export function parseCreateUidPolicyInput(input: unknown) {
  return createUidPolicyInputSchema.parse(input);
}

export function safeParseCreateUidPolicyInput(input: unknown) {
  return createUidPolicyInputSchema.safeParse(input);
}

export function parsePreviewUidPolicyInput(input: unknown) {
  return previewUidPolicyInputSchema.parse(input);
}

export function safeParsePreviewUidPolicyInput(input: unknown) {
  return previewUidPolicyInputSchema.safeParse(input);
}

export function parseListUidPoliciesQuery(input: unknown) {
  return listUidPoliciesQuerySchema.parse(input);
}

export function safeParseListUidPoliciesQuery(input: unknown) {
  return listUidPoliciesQuerySchema.safeParse(input);
}

export type UidPoliciesListUrlQuery = {
  organizationId?: string;
  status?: UidPolicyStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(UID_POLICY_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseUidPolicyListStatus(
  value?: string | null,
): UidPolicyStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status) ? (status as UidPolicyStatusValue) : undefined;
}

export function uidPolicyStatusFacetOptions(locale: Locale) {
  return UID_POLICY_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

export function parseUidPoliciesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): UidPoliciesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const organizationId = one(searchParams.organizationId)?.trim() || undefined;
  return {
    organizationId,
    status: parseUidPolicyListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE || UID_POLICY_LIST_LIMIT_DEFAULT,
  };
}

