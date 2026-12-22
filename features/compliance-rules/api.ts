import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import {
  complianceRuleSchema,
  listComplianceRulesQuerySchema,
  setComplianceRuleEnabledInputSchema,
  upsertComplianceRuleInputSchema,
  type ListComplianceRulesQuery,
  type SetComplianceRuleEnabledInputValue,
  type UpsertComplianceRuleInputValue,
} from "@/features/compliance-rules/schemas";
import type { ComplianceRule, Paginated } from "@/lib/api/types";

export function listComplianceRules(
  token: string,
  filters: { category?: string } = {},
) {
  return apiListAll<ComplianceRule>("/admin/compliance-rules", {
    token,
    query: filters,
  });
}

export function listComplianceRulesPage(
  token: string,
  filters: { category?: string; page?: number; pageSize?: number } = {},
): Promise<Paginated<ComplianceRule>> {
  return apiPage<ComplianceRule>("/admin/compliance-rules", {
    token,
    query: {
      category: filters.category || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export function getComplianceRule(token: string, code: string) {
  return apiRequest<ComplianceRule>(
    `/admin/compliance-rules/${encodeURIComponent(code)}`,
    { token },
  );
}

export function upsertComplianceRule(token: string, input: ComplianceRule) {
  return apiRequest<ComplianceRule>("/admin/compliance-rules", {
    method: "PUT",
    token,
    body: input,
  });
}

export function setComplianceRuleEnabled(
  token: string,
  code: string,
  enabled: boolean,
) {
  return apiRequest<ComplianceRule>(
    `/admin/compliance-rules/${encodeURIComponent(code)}/enabled`,
    {
      method: "PATCH",
      token,
      body: { enabled },
    },
  );
}

function logComplianceRuleParseFailure(scope: string, error: unknown) {
  console.error(`Compliance rule ${scope} failed schema parse`, error);
}

function keepComplianceRule(scope: string, rule: ComplianceRule): ComplianceRule {
  const parsed = complianceRuleSchema.safeParse(rule);
  if (!parsed.success) {
    logComplianceRuleParseFailure(scope, parsed.error.flatten());
  }
  return rule;
}

export async function listComplianceRulesForFeature(
  token: string,
  filters: ListComplianceRulesQuery | Record<string, unknown> = {},
): Promise<Paginated<ComplianceRule>> {
  const query = listComplianceRulesQuerySchema.parse(filters);
  const page = await listComplianceRulesPage(token, {
    category: query.category,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepComplianceRule("list row", row)),
  };
}

export async function getComplianceRuleForFeature(
  token: string,
  code: string,
): Promise<ComplianceRule> {
  const rule = await getComplianceRule(token, code);
  return keepComplianceRule("detail", rule);
}

export function upsertComplianceRuleForFeature(
  token: string,
  input: UpsertComplianceRuleInputValue,
) {
  return upsertComplianceRule(token, upsertComplianceRuleInputSchema.parse(input));
}

export function setComplianceRuleEnabledForFeature(
  token: string,
  code: string,
  input: SetComplianceRuleEnabledInputValue,
) {
  const parsed = setComplianceRuleEnabledInputSchema.parse(input);
  return setComplianceRuleEnabled(token, code, parsed.enabled);
}

