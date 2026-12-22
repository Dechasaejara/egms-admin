import { z } from "zod";
import { USER_TYPES } from "@/lib/api/types";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/** OpenAPI GET /field-officers `status` enum. */
export const FIELD_OFFICER_LIST_STATUSES = [
  "ACTIVE",
  "ON_LEAVE",
  "SUSPENDED",
  "DEACTIVATED",
] as const;

export { USER_TYPES };

export const FIELD_OFFICER_LIST_PAGE_DEFAULT = 1;
export const FIELD_OFFICER_LIST_LIMIT_DEFAULT = 20;
export const FIELD_OFFICER_LIST_LIMIT_MAX = 100;

export const fieldOfficerListStatusSchema = z.enum(FIELD_OFFICER_LIST_STATUSES);
export const fieldOfficerUserTypeSchema = z.enum(USER_TYPES);

const optionalText = z.string().optional();
const fieldOfficerStatusSchema = z.union([
  fieldOfficerListStatusSchema,
  z.string().min(1),
]);
const fieldOfficerUserTypeFieldSchema = z.union([
  fieldOfficerUserTypeSchema,
  z.string().min(1),
]);

const fieldOfficerRoleSchema = z.union([
  z.string(),
  z
    .object({
      id: z.string().min(1),
      code: optionalText,
      name: optionalText,
    })
    .passthrough(),
]);

const fieldOfficerMembershipSchema = z
  .object({
    organizationId: z.string().min(1),
    roleCode: optionalText,
    roles: z.array(z.string()).optional(),
    status: optionalText,
  })
  .passthrough();

export const fieldOfficerSchema = z
  .object({
    id: z.string().min(1),
    username: z.string().min(1),
    email: z.string().min(1),
    firstName: optionalText,
    lastName: optionalText,
    middleName: optionalText,
    phone: optionalText,
    userType: fieldOfficerUserTypeFieldSchema,
    status: fieldOfficerStatusSchema.optional(),
    accountProvider: optionalText,
    failedLoginCount: z.number().optional(),
    lockedUntil: z.string().nullable().optional(),
    updatedAt: optionalText,
    roles: z.array(fieldOfficerRoleSchema).optional(),
    permissions: z.array(z.string()).optional(),
    organizationId: z.string().nullable().optional(),
    organizations: z
      .array(
        z
          .object({
            id: z.string().min(1),
            organizationId: optionalText,
            name: optionalText,
          })
          .passthrough(),
      )
      .optional(),
    memberships: z.array(fieldOfficerMembershipSchema).optional(),
    preferredLanguageId: optionalText,
    mustChangePassword: z.boolean().optional(),
    externalSubject: z.string().nullable().optional(),
  })
  .passthrough();

export const createFieldOfficerInputSchema = z
  .object({
    username: z.string().min(1),
    email: z.string().min(1),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    phone: optionalText,
    middleName: optionalText,
    preferredLanguageId: optionalText,
  })
  .strict();

export const patchFieldOfficerStatusInputSchema = z
  .object({
    status: fieldOfficerListStatusSchema,
    reason: optionalText,
  })
  .strict();

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, fieldOfficerListStatusSchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(FIELD_OFFICER_LIST_LIMIT_MAX).optional());

export const listFieldOfficersQuerySchema = z
  .object({
    status: optionalStatusQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? FIELD_OFFICER_LIST_LIMIT_DEFAULT;
    return {
      status: query.status,
      page: query.page ?? FIELD_OFFICER_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type FieldOfficerListStatusValue = z.infer<
  typeof fieldOfficerListStatusSchema
>;
export type FieldOfficerRecord = z.infer<typeof fieldOfficerSchema>;
export type CreateFieldOfficerInputValue = z.infer<
  typeof createFieldOfficerInputSchema
>;
export type PatchFieldOfficerStatusInputValue = z.infer<
  typeof patchFieldOfficerStatusInputSchema
>;
export type ListFieldOfficersQuery = z.infer<typeof listFieldOfficersQuerySchema>;

export function parseFieldOfficer(input: unknown) {
  return fieldOfficerSchema.parse(input);
}

export function safeParseFieldOfficer(input: unknown) {
  return fieldOfficerSchema.safeParse(input);
}

export function parseCreateFieldOfficerInput(input: unknown) {
  return createFieldOfficerInputSchema.parse(input);
}

export function safeParseCreateFieldOfficerInput(input: unknown) {
  return createFieldOfficerInputSchema.safeParse(input);
}

export function parsePatchFieldOfficerStatusInput(input: unknown) {
  return patchFieldOfficerStatusInputSchema.parse(input);
}

export function safeParsePatchFieldOfficerStatusInput(input: unknown) {
  return patchFieldOfficerStatusInputSchema.safeParse(input);
}

export function parseListFieldOfficersQuery(input: unknown) {
  return listFieldOfficersQuerySchema.parse(input);
}

export function safeParseListFieldOfficersQuery(input: unknown) {
  return listFieldOfficersQuerySchema.safeParse(input);
}

export type FieldOfficerListStatus =
  (typeof FIELD_OFFICER_LIST_STATUSES)[number];

export type FieldOfficersListUrlQuery = {
  status?: FieldOfficerListStatus;
  page: number;
  pageSize: number;
};

function one(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseStatus(
  raw: string | undefined,
): FieldOfficerListStatus | undefined {
  if (!raw) return undefined;
  return (FIELD_OFFICER_LIST_STATUSES as readonly string[]).includes(raw)
    ? (raw as FieldOfficerListStatus)
    : undefined;
}

/**
 * URL ↔ list query. OpenAPI GET /field-officers: `page`, `limit`,
 * `sortBy`, `sortOrder`, optional `status`. No search.
 */
export function parseFieldOfficersListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): FieldOfficersListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const status = parseStatus(one(searchParams.status)?.trim());

  return {
    status,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

