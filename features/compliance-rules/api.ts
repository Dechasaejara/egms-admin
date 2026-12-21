import "server-only";

import {
  getComplianceRule,
  listComplianceRulesPage,
  setComplianceRuleEnabled,
  upsertComplianceRule,
} from "@/lib/api/compliance-rules-admin";
import type { ComplianceRule, Paginated } from "@/lib/api/types";
import {
  complianceRuleSchema,
  listComplianceRulesQuerySchema,
  setComplianceRuleEnabledInputSchema,
  upsertComplianceRuleInputSchema,
  type ListComplianceRulesQuery,
  type SetComplianceRuleEnabledInputValue,
  type UpsertComplianceRuleInputValue,
} from "@/features/compliance-rules/schemas";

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

export {
  getComplianceRule,
  listComplianceRules,
  listComplianceRulesPage,
  setComplianceRuleEnabled,
  upsertComplianceRule,
} from "@/lib/api/compliance-rules-admin";
