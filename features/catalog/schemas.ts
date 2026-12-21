import { z } from "zod";
import { PACKAGING_LEVELS } from "@/lib/api/types";

/**
 * Product lifecycle values. Locked to the live OpenAPI
 * `UpdateProductVariantDto.status` enum (products share the same lifecycle:
 * submit -> PENDING_APPROVAL, approve -> ACTIVE, reject -> REJECTED).
 */
export const PRODUCT_LIST_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "DISCONTINUED",
  "REJECTED",
] as const;

/** OpenAPI UpdateProductVariantDto.status / GET products `variantStatus`. */
export const PRODUCT_VARIANT_LIST_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "DISCONTINUED",
  "REJECTED",
] as const;

export { PACKAGING_LEVELS };

export const PRODUCT_VARIANT_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "DISCONTINUED",
  "REJECTED",
] as const;

export const PRODUCT_PACKAGING_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "ARCHIVED",
  "DELETED",
] as const;

export const CATALOG_LIST_PAGE_DEFAULT = 1;
export const CATALOG_LIST_LIMIT_DEFAULT = 20;
export const CATALOG_LIST_LIMIT_MAX = 100;

export const productListStatusSchema = z.enum(PRODUCT_LIST_STATUSES);
export const packagingLevelSchema = z.enum(PACKAGING_LEVELS);
export const productVariantStatusSchema = z.enum(PRODUCT_VARIANT_STATUSES);
export const productPackagingStatusSchema = z.enum(PRODUCT_PACKAGING_STATUSES);

const optionalText = z.string().optional();
const productStatusFieldSchema = z.union([
  productListStatusSchema,
  z.string().min(1),
]);

export const productVariantSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: optionalText,
    sku: optionalText,
    gtin: optionalText,
    volume: z.number().optional(),
    unitId: optionalText,
    status: optionalText,
  })
  .passthrough();

export const productPackagingSchema = z
  .object({
    id: z.string().min(1),
    level: z.union([packagingLevelSchema, z.string().min(1)]),
    code: z.string().min(1),
    unitsPerParent: z.number().optional(),
    widthMm: z.number().optional(),
    heightMm: z.number().optional(),
    depthMm: z.number().optional(),
    netWeightG: z.number().optional(),
    grossWeightG: z.number().optional(),
    status: optionalText,
  })
  .passthrough();

export const productSchema = z
  .object({
    id: z.string().min(1),
    organizationId: z.string().min(1),
    goodsCategoryId: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: optionalText,
    brandNameEn: optionalText,
    brandNameAm: optionalText,
    descriptionEn: optionalText,
    descriptionAm: optionalText,
    primaryUnitId: optionalText,
    manufacturerReference: optionalText,
    exciseRate: z.number().optional(),
    status: productStatusFieldSchema.optional(),
    variants: z.array(productVariantSchema).optional(),
    packaging: z.array(productPackagingSchema).optional(),
  })
  .passthrough();

export const createProductInputSchema = z
  .object({
    organizationId: z.string().min(1),
    goodsCategoryId: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: z.string().min(1),
    primaryUnitId: z.string().min(1),
    brandNameEn: optionalText,
    brandNameAm: optionalText,
    descriptionEn: optionalText,
    descriptionAm: optionalText,
    manufacturerReference: optionalText,
    productionLineIds: z.array(z.string().min(1)).optional(),
  })
  .strict();

export const updateProductInputSchema = z
  .object({
    nameEn: optionalText,
    nameAm: optionalText,
    brandNameEn: optionalText,
    brandNameAm: optionalText,
    descriptionEn: optionalText,
    descriptionAm: optionalText,
    productionLineIds: z.array(z.string().min(1)).optional(),
  })
  .strict();

export const createVariantInputSchema = z
  .object({
    code: z.string().min(1),
    nameEn: z.string().min(1),
    nameAm: z.string().min(1),
    sku: optionalText,
    gtin: optionalText,
    volume: z.number().optional(),
    unitId: optionalText,
    descriptionEn: optionalText,
    descriptionAm: optionalText,
  })
  .strict();

export const updateVariantInputSchema = z
  .object({
    nameEn: optionalText,
    nameAm: optionalText,
    descriptionEn: optionalText,
    descriptionAm: optionalText,
    status: productVariantStatusSchema.optional(),
    volume: z.number().optional(),
    sku: optionalText,
    gtin: optionalText,
  })
  .strict();

export const createPackagingInputSchema = z
  .object({
    level: packagingLevelSchema,
    code: z.string().min(1),
    unitsPerParent: z.number().optional(),
    widthMm: z.number().optional(),
    heightMm: z.number().optional(),
    depthMm: z.number().optional(),
    netWeightG: z.number().optional(),
    grossWeightG: z.number().optional(),
  })
  .strict();

export const updatePackagingInputSchema = z
  .object({
    unitsPerParent: z.number().optional(),
    status: productPackagingStatusSchema.optional(),
    widthMm: z.number().optional(),
    heightMm: z.number().optional(),
    depthMm: z.number().optional(),
    netWeightG: z.number().optional(),
    grossWeightG: z.number().optional(),
  })
  .strict();

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, productListStatusSchema.optional());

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
}, z.coerce.number().int().min(1).max(CATALOG_LIST_LIMIT_MAX).optional());

const optionalVariantStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, z.enum(PRODUCT_VARIANT_LIST_STATUSES).optional());

export const listProductsQuerySchema = z
  .object({
    organizationId: optionalSearchQuery,
    search: optionalSearchQuery,
    status: optionalStatusQuery,
    variantStatus: optionalVariantStatusQuery,
    goodsCategoryId: optionalSearchQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? CATALOG_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      search: query.search,
      status: query.status,
      variantStatus: query.variantStatus,
      goodsCategoryId: query.goodsCategoryId,
      page: query.page ?? CATALOG_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ProductListStatusValue = z.infer<typeof productListStatusSchema>;
export type PackagingLevelValue = z.infer<typeof packagingLevelSchema>;
export type ProductRecord = z.infer<typeof productSchema>;
export type CreateProductInputValue = z.infer<typeof createProductInputSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

export function parseProduct(input: unknown) {
  return productSchema.parse(input);
}

export function safeParseProduct(input: unknown) {
  return productSchema.safeParse(input);
}

export function parseCreateProductInput(input: unknown) {
  return createProductInputSchema.parse(input);
}

export function safeParseCreateProductInput(input: unknown) {
  return createProductInputSchema.safeParse(input);
}

export function parseListProductsQuery(input: unknown) {
  return listProductsQuerySchema.parse(input);
}

export function safeParseListProductsQuery(input: unknown) {
  return listProductsQuerySchema.safeParse(input);
}

const PRODUCT_LIST_STATUS_SET = new Set<string>(PRODUCT_LIST_STATUSES);

export function parseProductListStatus(
  value?: string | null,
): ProductListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return PRODUCT_LIST_STATUS_SET.has(status)
    ? (status as ProductListStatusValue)
    : undefined;
}
