import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

/**
 * Sibling `egms-docs` was unavailable. Values follow the live admin UI, // pragma: allowlist secret
 * `lib/api/compliance-rules-admin.ts`, and rule form categories/severities. // pragma: allowlist secret
 */
export const COMPLIANCE_RULE_CATEGORIES = [
  "VERIFICATION",
  "LICENSING",
  "STAMPS",
  "GENERAL",
] as const;

export const COMPLIANCE_RULE_SEVERITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const;

export const COMPLIANCE_RULE_LIST_PAGE_DEFAULT = 1;
export const COMPLIANCE_RULE_LIST_LIMIT_DEFAULT = 20;
export const COMPLIANCE_RULE_LIST_LIMIT_MAX = 100;

export const complianceRuleCategorySchema = z.enum(COMPLIANCE_RULE_CATEGORIES);
export const complianceRuleSeveritySchema = z.enum(COMPLIANCE_RULE_SEVERITIES);

const optionalText = z.string().optional();

export const complianceRuleSchema = z
  .object({
    code: z.string().min(1),
    name: optionalText,
    category: optionalText,
    severity: optionalText,
    expression: z.record(z.unknown()).nullable().optional(),
    enabled: z.boolean().optional(),
  })
  .passthrough();

export const upsertComplianceRuleInputSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  category: complianceRuleCategorySchema,
  severity: complianceRuleSeveritySchema.optional(),
  expression: z.record(z.unknown()).nullable().optional(),
  enabled: z.boolean().optional(),
});

export const setComplianceRuleEnabledInputSchema = z.object({
  enabled: z.boolean(),
});

const optionalCategoryQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, complianceRuleCategorySchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(COMPLIANCE_RULE_LIST_LIMIT_MAX).optional());

export const listComplianceRulesQuerySchema = z
  .object({
    category: optionalCategoryQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit =
      query.limit ?? query.pageSize ?? COMPLIANCE_RULE_LIST_LIMIT_DEFAULT;
    return {
      category: query.category,
      page: query.page ?? COMPLIANCE_RULE_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ComplianceRuleCategoryValue = z.infer<
  typeof complianceRuleCategorySchema
>;
export type ComplianceRuleSeverityValue = z.infer<
  typeof complianceRuleSeveritySchema
>;
export type ComplianceRuleRecord = z.infer<typeof complianceRuleSchema>;
export type UpsertComplianceRuleInputValue = z.infer<
  typeof upsertComplianceRuleInputSchema
>;
export type SetComplianceRuleEnabledInputValue = z.infer<
  typeof setComplianceRuleEnabledInputSchema
>;
export type ListComplianceRulesQuery = z.infer<
  typeof listComplianceRulesQuerySchema
>;

export function parseComplianceRule(input: unknown) {
  return complianceRuleSchema.parse(input);
}

export function safeParseComplianceRule(input: unknown) {
  return complianceRuleSchema.safeParse(input);
}

export function parseUpsertComplianceRuleInput(input: unknown) {
  return upsertComplianceRuleInputSchema.parse(input);
}

export function safeParseUpsertComplianceRuleInput(input: unknown) {
  return upsertComplianceRuleInputSchema.safeParse(input);
}

export function parseSetComplianceRuleEnabledInput(input: unknown) {
  return setComplianceRuleEnabledInputSchema.parse(input);
}

export function safeParseSetComplianceRuleEnabledInput(input: unknown) {
  return setComplianceRuleEnabledInputSchema.safeParse(input);
}

export function parseListComplianceRulesQuery(input: unknown) {
  return listComplianceRulesQuerySchema.parse(input);
}

export function safeParseListComplianceRulesQuery(input: unknown) {
  return listComplianceRulesQuerySchema.safeParse(input);
}

const CATEGORY_SET = new Set<string>(COMPLIANCE_RULE_CATEGORIES);

export function parseComplianceRuleCategory(
  value?: string | null,
): ComplianceRuleCategoryValue | undefined {
  const category = value?.trim().toUpperCase();
  if (!category) return undefined;
  return CATEGORY_SET.has(category)
    ? (category as ComplianceRuleCategoryValue)
    : undefined;
}

export type ComplianceRulesListUrlQuery = {
  category?: ComplianceRuleCategoryValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseComplianceRulesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ComplianceRulesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    category: parseComplianceRuleCategory(one(searchParams.category)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

