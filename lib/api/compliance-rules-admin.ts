import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { ComplianceRule } from "@/lib/api/types";

export function listComplianceRules(
  token: string,
  filters: { category?: string } = {},
) {
  return apiListAll<ComplianceRule>("/admin/compliance-rules", {
    token,
    query: filters,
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
