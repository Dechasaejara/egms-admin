import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import {
  parseComplianceRuleCategory,
  type ComplianceRuleCategoryValue,
} from "@/features/compliance-rules/schemas";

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
