import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow `lib/api/distribution.ts`,
 * `lib/api/types.ts` `DistributionPartner`, and the live `/distribution` UI.
 */
export const DISTRIBUTION_PARTNER_TYPES = ["DISTRIBUTOR", "AGENT"] as const;

export const DISTRIBUTION_PARTNER_STATUSES = [
  "ACTIVE",
  "SUSPENDED",
  "ARCHIVED",
] as const;

export const DISTRIBUTION_LIST_PAGE_DEFAULT = 1;
export const DISTRIBUTION_LIST_LIMIT_DEFAULT = 20;
export const DISTRIBUTION_LIST_LIMIT_MAX = 100;

export const DISTRIBUTION_PERMISSIONS = {
  read: "distribution:read",
  create: "distribution:create",
  update: "distribution:update",
} as const;

export const distributionPartnerTypeSchema = z.enum(DISTRIBUTION_PARTNER_TYPES);
export const distributionPartnerStatusSchema = z.enum(
  DISTRIBUTION_PARTNER_STATUSES,
);

const optionalText = z.string().optional();
const optionalNullableNumber = z.number().nullable().optional();

export const distributionPartnerSchema = z
  .object({
    id: z.string().min(1),
    organizationId: optionalText,
    code: optionalText,
    nameEn: optionalText,
    nameAm: optionalText,
    type: optionalText,
    status: optionalText,
    regionId: optionalText,
    addressLine1: optionalText,
    latitude: optionalNullableNumber,
    longitude: optionalNullableNumber,
    distributionRadiusKm: optionalNullableNumber,
  })
  .passthrough();

export const createDistributionPartnerInputSchema = z.object({
  organizationId: z.string().min(1),
  code: z.string().min(1),
  nameEn: z.string().min(1),
  nameAm: z.string().min(1),
  type: distributionPartnerTypeSchema,
  regionId: optionalText,
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  distributionRadiusKm: z.number().min(0).optional(),
});

export const updateDistributionPartnerInputSchema = z.object({
  nameEn: z.string().min(1),
  nameAm: z.string().min(1),
  regionId: optionalText,
  addressLine1: optionalText,
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  distributionRadiusKm: z.number().min(0).optional(),
});

export const setDistributionPartnerStatusInputSchema = z.object({
  status: distributionPartnerStatusSchema,
});

const optionalSearchQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim();
  return value;
}, z.string().min(1).optional());

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, distributionPartnerStatusSchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(DISTRIBUTION_LIST_LIMIT_MAX).optional());

export const listDistributionPartnersQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    status: optionalStatusQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? DISTRIBUTION_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      page: query.page ?? DISTRIBUTION_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type DistributionPartnerTypeValue = z.infer<
  typeof distributionPartnerTypeSchema
>;
export type DistributionPartnerStatusValue = z.infer<
  typeof distributionPartnerStatusSchema
>;
export type DistributionPartnerRecord = z.infer<
  typeof distributionPartnerSchema
>;
export type CreateDistributionPartnerInputValue = z.infer<
  typeof createDistributionPartnerInputSchema
>;
export type UpdateDistributionPartnerInputValue = z.infer<
  typeof updateDistributionPartnerInputSchema
>;
export type ListDistributionPartnersQuery = z.infer<
  typeof listDistributionPartnersQuerySchema
>;

export function parseDistributionPartner(input: unknown) {
  return distributionPartnerSchema.parse(input);
}

export function safeParseDistributionPartner(input: unknown) {
  return distributionPartnerSchema.safeParse(input);
}

export function parseCreateDistributionPartnerInput(input: unknown) {
  return createDistributionPartnerInputSchema.parse(input);
}

export function safeParseCreateDistributionPartnerInput(input: unknown) {
  return createDistributionPartnerInputSchema.safeParse(input);
}

export function parseListDistributionPartnersQuery(input: unknown) {
  return listDistributionPartnersQuerySchema.parse(input);
}

export function safeParseListDistributionPartnersQuery(input: unknown) {
  return listDistributionPartnersQuerySchema.safeParse(input);
}

export type DistributionListUrlQuery = {
  organizationId?: string;
  status?: DistributionPartnerStatusValue;
  page: number;
  pageSize: number;
};

const STATUS_SET = new Set<string>(DISTRIBUTION_PARTNER_STATUSES);

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseDistributionPartnerListStatus(
  value?: string | null,
): DistributionPartnerStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return STATUS_SET.has(status)
    ? (status as DistributionPartnerStatusValue)
    : undefined;
}

export function parseDistributionListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): DistributionListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    status: parseDistributionPartnerListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize:
      pagination.pageSize ||
      DEFAULT_PAGE_SIZE ||
      DISTRIBUTION_LIST_LIMIT_DEFAULT,
  };
}

