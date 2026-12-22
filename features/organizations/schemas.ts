import { z } from "zod";
import { ORGANIZATION_TYPES } from "@/lib/api/types";
import {
  ORGANIZATION_LIST_KYC_STATUSES,
  ORGANIZATION_LIST_STATUSES,
} from "@/features/organizations/organizations-list";

export {
  ORGANIZATION_LIST_KYC_STATUSES,
  ORGANIZATION_LIST_STATUSES,
  ORGANIZATION_TYPES,
};

export const ORGANIZATION_LIST_PAGE_DEFAULT = 1;
export const ORGANIZATION_LIST_LIMIT_DEFAULT = 20;
export const ORGANIZATION_LIST_LIMIT_MAX = 100;

export const organizationListStatusSchema = z.enum(ORGANIZATION_LIST_STATUSES);
export const organizationKycStatusSchema = z.enum(ORGANIZATION_LIST_KYC_STATUSES);
export const organizationTypeSchema = z.enum(ORGANIZATION_TYPES);

const optionalText = z.string().optional();
const organizationStatusSchema = z.union([
  organizationListStatusSchema,
  z.string().min(1),
]);
const organizationKycFieldSchema = z.union([
  organizationKycStatusSchema,
  z.string().min(1),
]);

export const organizationSchema = z
  .object({
    id: z.string().min(1),
    organizationType: organizationTypeSchema,
    organizationCode: optionalText,
    legalNameEn: z.string().min(1),
    legalNameAm: optionalText,
    tradeNameEn: optionalText,
    tradeNameAm: optionalText,
    tin: z.string().min(1),
    registrationNumber: optionalText,
    status: organizationStatusSchema.optional(),
    kycStatus: organizationKycFieldSchema.optional(),
    website: optionalText,
    contactEmail: optionalText,
    contactPhone: optionalText,
    regionId: optionalText,
    zoneId: optionalText,
    woredaId: optionalText,
    kebeleId: optionalText,
    createdAt: optionalText,
    kycVerifiedAt: optionalText,
    approvedAt: optionalText,
  })
  .passthrough();

export const createOrganizationInputSchema = z.object({
  organizationType: organizationTypeSchema,
  legalNameEn: z.string().min(1),
  legalNameAm: z.string().min(1),
  tin: z.string().min(1),
  tradeNameEn: optionalText,
  tradeNameAm: optionalText,
  registrationNumber: optionalText,
  regionId: optionalText,
  zoneId: optionalText,
  woredaId: optionalText,
  kebeleId: optionalText,
  website: optionalText,
  contactEmail: optionalText,
  contactPhone: optionalText,
});

export const updateOrganizationInputSchema = z
  .object({
    legalNameEn: optionalText,
    legalNameAm: optionalText,
    tradeNameEn: optionalText,
    tradeNameAm: optionalText,
    website: optionalText,
    contactEmail: optionalText,
    contactPhone: optionalText,
  })
  .strict();

export const reviewOrganizationKycInputSchema = z
  .object({
    notes: optionalText,
    provider: optionalText,
    documentObjectIds: z.array(z.string().min(1)).optional(),
  })
  .strict();

export const ORGANIZATION_MEMBER_STATUSES = ["ACTIVE", "SUSPENDED"] as const;
export const organizationMemberStatusSchema = z.enum(
  ORGANIZATION_MEMBER_STATUSES,
);

export const createOrganizationMemberInputSchema = z
  .object({
    username: z.string().min(1),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    roleCode: z.string().min(1),
    email: optionalText,
    phone: optionalText,
    middleName: optionalText,
  })
  .strict();

export const updateOrganizationMemberInputSchema = z
  .object({
    status: organizationMemberStatusSchema.optional(),
    roleCode: optionalText,
  })
  .strict();

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, organizationListStatusSchema.optional());

const optionalOrganizationTypeQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, organizationTypeSchema.optional());

const optionalSearchQuery = z.preprocess((value) => {
  if (typeof value !== "string") return value ?? undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}, z.string().optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(ORGANIZATION_LIST_LIMIT_MAX).optional());

export const listOrganizationsQuerySchema = z
  .object({
    search: optionalSearchQuery,
    status: optionalStatusQuery,
    organizationType: optionalOrganizationTypeQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? ORGANIZATION_LIST_LIMIT_DEFAULT;
    return {
      search: query.search,
      status: query.status,
      organizationType: query.organizationType,
      page: query.page ?? ORGANIZATION_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type OrganizationListStatusValue = z.infer<
  typeof organizationListStatusSchema
>;
export type OrganizationKycStatusValue = z.infer<
  typeof organizationKycStatusSchema
>;
export type OrganizationTypeValue = z.infer<typeof organizationTypeSchema>;
export type OrganizationRecord = z.infer<typeof organizationSchema>;
export type CreateOrganizationInputValue = z.infer<
  typeof createOrganizationInputSchema
>;
export type UpdateOrganizationInputValue = z.infer<
  typeof updateOrganizationInputSchema
>;
export type CreateOrganizationMemberInputValue = z.infer<
  typeof createOrganizationMemberInputSchema
>;
export type ListOrganizationsQuery = z.infer<typeof listOrganizationsQuerySchema>;

export function parseOrganization(input: unknown) {
  return organizationSchema.parse(input);
}

export function safeParseOrganization(input: unknown) {
  return organizationSchema.safeParse(input);
}

export function parseCreateOrganizationInput(input: unknown) {
  return createOrganizationInputSchema.parse(input);
}

export function safeParseCreateOrganizationInput(input: unknown) {
  return createOrganizationInputSchema.safeParse(input);
}

export function parseListOrganizationsQuery(input: unknown) {
  return listOrganizationsQuerySchema.parse(input);
}

export function safeParseListOrganizationsQuery(input: unknown) {
  return listOrganizationsQuerySchema.safeParse(input);
}

export const organizationMemberSchema = z
  .object({
    id: z.string().min(1),
    userId: z.string().min(1),
    organizationId: optionalText,
    roleCode: optionalText,
    status: z.string().min(1).optional(),
    user: z
      .object({
        id: z.string().optional(),
        email: optionalText,
        firstName: optionalText,
        lastName: optionalText,
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export function safeParseOrganizationMember(input: unknown) {
  return organizationMemberSchema.safeParse(input);
}
