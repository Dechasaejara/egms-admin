import { z } from "zod";
import { FACILITY_TYPES } from "@/lib/api/types";
import { FACILITY_LIST_STATUSES } from "@/features/facilities/facilities-list";

export { FACILITY_LIST_STATUSES, FACILITY_TYPES };

export const FACILITY_LIST_PAGE_DEFAULT = 1;
export const FACILITY_LIST_LIMIT_DEFAULT = 20;
export const FACILITY_LIST_LIMIT_MAX = 100;

export const facilityListStatusSchema = z.enum(FACILITY_LIST_STATUSES);
export const facilityTypeSchema = z.enum(FACILITY_TYPES);

const optionalText = z.string().optional();
const facilityStatusSchema = z.union([
  facilityListStatusSchema,
  z.string().min(1),
]);

export const facilitySchema = z
  .object({
    id: z.string().min(1),
    organizationId: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: optionalText,
    type: facilityTypeSchema,
    status: facilityStatusSchema.optional(),
    addressLine1: optionalText,
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    regionId: optionalText,
    zoneId: optionalText,
    woredaId: optionalText,
    kebeleId: optionalText,
    code: optionalText,
  })
  .passthrough();

export const createFacilityWarehouseInputSchema = z
  .object({
    nameEn: z.string().min(1),
    nameAm: z.string().min(1),
    regionId: z.string().min(1),
    zoneId: z.string().min(1),
    woredaId: z.string().min(1),
    kebeleId: z.string().min(1),
    addressLine1: optionalText,
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    distributionRadiusKm: z.number().optional(),
  })
  .strict();

export const createFacilityInputSchema = z
  .object({
    organizationId: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: z.string().min(1),
    type: facilityTypeSchema,
    regionId: z.string().min(1),
    zoneId: z.string().min(1),
    woredaId: z.string().min(1),
    kebeleId: z.string().min(1),
    addressLine1: optionalText,
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    parentFacilityId: optionalText,
    distributionRadiusKm: z.number().optional(),
    warehouses: z.array(createFacilityWarehouseInputSchema).optional(),
  })
  .strict();

export const updateFacilityInputSchema = z
  .object({
    nameEn: optionalText,
    nameAm: optionalText,
    addressLine1: optionalText,
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    distributionRadiusKm: z.number().optional(),
  })
  .strict();

export const createProductionLineInputSchema = z
  .object({
    lineCode: z.string().min(1),
    name: z.string().min(1),
    description: optionalText,
  })
  .strict();

export const updateProductionLineInputSchema = z
  .object({
    name: optionalText,
    description: optionalText,
  })
  .strict();

export const createProductionRunInputSchema = z
  .object({
    productId: z.string().min(1),
    plannedQuantity: z.number().optional(),
  })
  .strict();

export const updateProductionRunInputSchema = z
  .object({
    plannedQuantity: z.number().optional(),
  })
  .strict();

export const completeProductionRunInputSchema = z
  .object({
    actualQuantity: z.number(),
  })
  .strict();

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, facilityListStatusSchema.optional());

const optionalTypeQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, facilityTypeSchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(FACILITY_LIST_LIMIT_MAX).optional());

export const listFacilitiesQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    status: optionalStatusQuery,
    type: optionalTypeQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? FACILITY_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      status: query.status,
      type: query.type,
      page: query.page ?? FACILITY_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type FacilityListStatusValue = z.infer<typeof facilityListStatusSchema>;
export type FacilityTypeValue = z.infer<typeof facilityTypeSchema>;
export type FacilityRecord = z.infer<typeof facilitySchema>;
export type CreateFacilityInputValue = z.infer<typeof createFacilityInputSchema>;
export type UpdateFacilityInputValue = z.infer<typeof updateFacilityInputSchema>;
export type ListFacilitiesQuery = z.infer<typeof listFacilitiesQuerySchema>;

export function parseFacility(input: unknown) {
  return facilitySchema.parse(input);
}

export function safeParseFacility(input: unknown) {
  return facilitySchema.safeParse(input);
}

export function parseCreateFacilityInput(input: unknown) {
  return createFacilityInputSchema.parse(input);
}

export function safeParseCreateFacilityInput(input: unknown) {
  return createFacilityInputSchema.safeParse(input);
}

export function parseListFacilitiesQuery(input: unknown) {
  return listFacilitiesQuerySchema.parse(input);
}

export function safeParseListFacilitiesQuery(input: unknown) {
  return listFacilitiesQuerySchema.safeParse(input);
}
