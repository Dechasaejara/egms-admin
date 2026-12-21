import { z } from "zod";
import { INSPECTION_TYPES, RECORD_STATUSES } from "@/lib/api/types";

/**
 * Sibling `egms-docs` was unavailable in this environment. Values follow
 * `lib/api/inspection-templates.ts` and `lib/api/types.ts` (`INSPECTION_TYPES`).
 */
export { INSPECTION_TYPES };

export const INSPECTION_TEMPLATES_LIST_PAGE_DEFAULT = 1;
export const INSPECTION_TEMPLATES_LIST_LIMIT_DEFAULT = 20;
export const INSPECTION_TEMPLATES_LIST_LIMIT_MAX = 100;
export const INSPECTION_TEMPLATE_STATUSES = RECORD_STATUSES;

export const inspectionTypeSchema = z.enum(INSPECTION_TYPES);
export const inspectionTemplateStatusSchema = z.enum(
  INSPECTION_TEMPLATE_STATUSES,
);

const optionalText = z.string().optional();

export const inspectionChecklistItemSchema = z
  .object({
    code: optionalText,
    labelEn: z.string().min(1),
    labelAm: optionalText,
    required: z.boolean().optional(),
    position: z.number().optional(),
  })
  .passthrough();

export const inspectionTemplateSchema = z
  .object({
    id: z.string().min(1),
    code: optionalText,
    nameEn: z.string().min(1),
    nameAm: optionalText,
    inspectionType: z.union([inspectionTypeSchema, z.string().min(1)]),
    version: z.number().optional(),
    isDefault: z.boolean().optional(),
    status: z.string().optional(),
    checklist: z.array(inspectionChecklistItemSchema).optional(),
    deletedAt: z.string().nullable().optional(),
  })
  .passthrough();

export const createInspectionTemplateInputSchema = z.object({
  code: z.string().min(1),
  nameEn: z.string().min(1),
  nameAm: z.string().min(1),
  inspectionType: inspectionTypeSchema,
  isDefault: z.boolean().optional(),
  checklist: z.array(inspectionChecklistItemSchema).optional(),
});

export const updateInspectionTemplateInputSchema = z.object({
  nameEn: z.string().min(1).optional(),
  nameAm: z.string().min(1).optional(),
  inspectionType: inspectionTypeSchema.optional(),
  isDefault: z.boolean().optional(),
  status: inspectionTemplateStatusSchema.optional(),
  checklist: z.array(inspectionChecklistItemSchema).optional(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce
  .number()
  .int()
  .min(1)
  .max(INSPECTION_TEMPLATES_LIST_LIMIT_MAX)
  .optional());

export const listInspectionTemplatesQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? INSPECTION_TEMPLATES_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? INSPECTION_TEMPLATES_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ListInspectionTemplatesQuery = z.infer<
  typeof listInspectionTemplatesQuerySchema
>;

export function parseListInspectionTemplatesQuery(input: unknown) {
  return listInspectionTemplatesQuerySchema.parse(input);
}

export function safeParseListInspectionTemplatesQuery(input: unknown) {
  return listInspectionTemplatesQuerySchema.safeParse(input);
}

export function safeParseCreateInspectionTemplateInput(input: unknown) {
  return createInspectionTemplateInputSchema.safeParse(input);
}

export function safeParseUpdateInspectionTemplateInput(input: unknown) {
  return updateInspectionTemplateInputSchema.safeParse(input);
}

export function safeParseInspectionTemplate(input: unknown) {
  return inspectionTemplateSchema.safeParse(input);
}
