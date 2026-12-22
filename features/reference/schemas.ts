import { z } from "zod";
import { ADMIN_REFERENCE_RESOURCES } from "@/lib/api/types";
import { RECORD_STATUSES } from "@/lib/api/types";
import { REFERENCE_SLUGS } from "@/features/reference/reference-resources";

export { ADMIN_REFERENCE_RESOURCES, REFERENCE_SLUGS };

export const CATEGORY_API_RESOURCE = "goods-categories" as const;
export const REFERENCE_LIST_PAGE_DEFAULT = 1;
export const REFERENCE_LIST_LIMIT_DEFAULT = 20;
export const REFERENCE_LIST_LIMIT_MAX = 100;
export const REFERENCE_RECORD_STATUSES = RECORD_STATUSES;

export const adminReferenceResourceSchema = z.enum(ADMIN_REFERENCE_RESOURCES);
export const referenceSlugSchema = z.enum(REFERENCE_SLUGS);
export const referenceRecordStatusSchema = z.enum(REFERENCE_RECORD_STATUSES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const adminReferenceRowSchema = z
  .object({
    id: z.string().min(1),
    code: z.string().min(1),
    nameEn: optionalText,
    nameAm: optionalText,
    name: optionalText,
    nativeName: optionalText,
    descriptionEn: optionalNullableText,
    descriptionAm: optionalNullableText,
    status: optionalText,
    isExciseable: z.boolean().optional(),
    parentId: optionalNullableText,
    symbol: optionalText,
    decimalScale: z.number().optional(),
    isPublic: z.boolean().optional(),
    effectiveFrom: optionalNullableText,
    effectiveTo: optionalNullableText,
    regionId: optionalText,
    zoneId: optionalText,
    woredaId: optionalText,
  })
  .passthrough();

export const categoryRecordSchema = adminReferenceRowSchema.extend({
  nameEn: z.string().min(1),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(REFERENCE_LIST_LIMIT_MAX).optional());

export const listAdminReferenceQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? REFERENCE_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? REFERENCE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export const listCategoriesQuerySchema = listAdminReferenceQuerySchema;

export const createCategoryInputSchema = z.object({
  code: z.string().min(1),
  nameEn: z.string().min(1),
  nameAm: z.string().min(1),
  parentId: optionalText,
  isExciseable: z.boolean().optional(),
  descriptionEn: optionalText,
  descriptionAm: optionalText,
  status: referenceRecordStatusSchema.optional(),
  effectiveFrom: optionalNullableText,
  effectiveTo: optionalNullableText,
});

export const updateCategoryInputSchema = z.object({
  nameEn: optionalText,
  nameAm: optionalText,
  descriptionEn: optionalText,
  descriptionAm: optionalText,
  status: referenceRecordStatusSchema.optional(),
  effectiveFrom: optionalNullableText,
  effectiveTo: optionalNullableText,
});

export type AdminReferenceResourceValue = z.infer<
  typeof adminReferenceResourceSchema
>;
export type ReferenceSlugValue = z.infer<typeof referenceSlugSchema>;
export type ReferenceRecordStatusValue = z.infer<
  typeof referenceRecordStatusSchema
>;
export type AdminReferenceRowRecord = z.infer<typeof adminReferenceRowSchema>;
export type CategoryRecord = z.infer<typeof categoryRecordSchema>;
export type ListAdminReferenceQuery = z.infer<
  typeof listAdminReferenceQuerySchema
>;
export type CreateCategoryInputValue = z.infer<typeof createCategoryInputSchema>;
export type UpdateCategoryInputValue = z.infer<typeof updateCategoryInputSchema>;

export function parseAdminReferenceRow(input: unknown) {
  return adminReferenceRowSchema.parse(input);
}

export function safeParseAdminReferenceRow(input: unknown) {
  return adminReferenceRowSchema.safeParse(input);
}

export function parseCategoryRecord(input: unknown) {
  return categoryRecordSchema.parse(input);
}

export function safeParseCategoryRecord(input: unknown) {
  return categoryRecordSchema.safeParse(input);
}

export function parseListAdminReferenceQuery(input: unknown) {
  return listAdminReferenceQuerySchema.parse(input);
}

export function safeParseListAdminReferenceQuery(input: unknown) {
  return listAdminReferenceQuerySchema.safeParse(input);
}

export function parseListCategoriesQuery(input: unknown) {
  return listCategoriesQuerySchema.parse(input);
}

export function safeParseListCategoriesQuery(input: unknown) {
  return listCategoriesQuerySchema.safeParse(input);
}

export function parseCreateCategoryInput(input: unknown) {
  return createCategoryInputSchema.parse(input);
}

export function safeParseCreateCategoryInput(input: unknown) {
  return createCategoryInputSchema.safeParse(input);
}

export function parseUpdateCategoryInput(input: unknown) {
  return updateCategoryInputSchema.parse(input);
}

export function safeParseUpdateCategoryInput(input: unknown) {
  return updateCategoryInputSchema.safeParse(input);
}

export function parseAdminReferenceResource(input: unknown) {
  return adminReferenceResourceSchema.parse(input);
}

export function safeParseAdminReferenceResource(input: unknown) {
  return adminReferenceResourceSchema.safeParse(input);
}
