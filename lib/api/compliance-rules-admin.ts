import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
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
