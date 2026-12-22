import { z } from "zod";
import { RECORD_STATUSES } from "@/lib/api/types";
import { statusLabel, type Locale } from "@/lib/i18n";

export const EXCISE_TARIFF_STATUSES = RECORD_STATUSES;

export const exciseTariffStatusSchema = z.enum(EXCISE_TARIFF_STATUSES);

const optionalNullableText = z.string().nullable().optional();

export const exciseTariffSchema = z
  .object({
    id: z.string().min(1),
    goodsCategoryId: z.string().min(1),
    goodsCategory: z
      .object({
        id: z.string().optional(),
        code: z.string().optional(),
        nameEn: z.string().optional(),
        nameAm: z.string().optional(),
      })
      .passthrough()
      .optional(),
    rate: z.number(),
    effectiveFrom: optionalNullableText,
    effectiveTo: optionalNullableText,
    status: z.string().optional(),
  })
  .passthrough();

export const createExciseTariffInputSchema = z.object({
  goodsCategoryId: z.string().min(1),
  rate: z.number(),
  effectiveFrom: optionalNullableText,
  effectiveTo: optionalNullableText,
  status: exciseTariffStatusSchema.optional(),
});

export const updateExciseTariffInputSchema = z.object({
  rate: z.number().optional(),
  effectiveFrom: optionalNullableText,
  effectiveTo: optionalNullableText,
  status: exciseTariffStatusSchema.optional(),
});

export const listExciseTariffsQuerySchema = z
  .object({
    includeInactive: z.boolean().optional(),
  })
  .strict()
  .transform((query) => ({
    includeInactive: query.includeInactive === true,
  }));

export type ExciseTariffStatusValue = z.infer<typeof exciseTariffStatusSchema>;
export type ExciseTariffRecord = z.infer<typeof exciseTariffSchema>;
export type CreateExciseTariffInputValue = z.infer<
  typeof createExciseTariffInputSchema
>;
export type UpdateExciseTariffInputValue = z.infer<
  typeof updateExciseTariffInputSchema
>;
export type ListExciseTariffsQuery = z.infer<typeof listExciseTariffsQuerySchema>;

export function parseExciseTariff(input: unknown) {
  return exciseTariffSchema.parse(input);
}

export function safeParseExciseTariff(input: unknown) {
  return exciseTariffSchema.safeParse(input);
}

export function parseCreateExciseTariffInput(input: unknown) {
  return createExciseTariffInputSchema.parse(input);
}

export function safeParseCreateExciseTariffInput(input: unknown) {
  return createExciseTariffInputSchema.safeParse(input);
}

export function parseUpdateExciseTariffInput(input: unknown) {
  return updateExciseTariffInputSchema.parse(input);
}

export function safeParseUpdateExciseTariffInput(input: unknown) {
  return updateExciseTariffInputSchema.safeParse(input);
}

export function parseListExciseTariffsQuery(input: unknown) {
  return listExciseTariffsQuerySchema.parse(input);
}

export function safeParseListExciseTariffsQuery(input: unknown) {
  return listExciseTariffsQuerySchema.safeParse(input);
}

export const EXCISE_TARIFF_ACTIVE_ONLY_VALUE = "false";

export type ExciseTariffsListUrlQuery = {
  includeInactive: boolean;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseExciseTariffsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ExciseTariffsListUrlQuery {
  const raw = one(searchParams.includeInactive)?.trim().toLowerCase();
  return { includeInactive: raw !== EXCISE_TARIFF_ACTIVE_ONLY_VALUE };
}

export function exciseTariffActiveFacetOptions(locale: Locale) {
  return [
    {
      value: EXCISE_TARIFF_ACTIVE_ONLY_VALUE,
      label: statusLabel(locale, "ACTIVE"),
    },
  ];
}

