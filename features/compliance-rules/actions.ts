"use server";

import { hasAdminSystem } from "@/lib/auth/permissions";
import {
  setComplianceRuleEnabled,
  upsertComplianceRule,
} from "@/features/compliance-rules/api";
import type { ComplianceRule } from "@/lib/api/types";
import { runMutation, runRedirect, type ActionState } from "@/lib/actions/state";
import { buildComplianceRuleExpression } from "@/features/compliance-rules/compliance-rule-form";
import { requireAll, textField } from "@/lib/validation/form-data";

export async function upsertComplianceRuleAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const required = requireAll(formData, [
    { name: "code", errorKey: "validation.requiredCode" },
    { name: "name", errorKey: "validation.requiredName" },
    { name: "category", errorKey: "admin.ruleCategoryRequired" },
  ]);
  if (required) return required;

  const category = textField(formData, "category");
  const built = buildComplianceRuleExpression(category, formData);
  if (!("success" in built)) return built;

  const input: ComplianceRule = {
    code: textField(formData, "code"),
    name: textField(formData, "name"),
    category,
    severity: textField(formData, "severity") || undefined,
    expression: built.expression,
    enabled: formData.get("enabled") === "on",
  };

  const code = input.code;
  if (formData.get("_modal") === "1") {
    return runMutation("/compliance-rules", (token) => upsertComplianceRule(token, input), {
      okKey: "toast.complianceRuleSaved",
      authorize: hasAdminSystem,

    });
  }

  return runRedirect(async (token) => {
    await upsertComplianceRule(token, input);
    return `/compliance-rules/${encodeURIComponent(code)}`;
  }, hasAdminSystem);
}

export async function setComplianceRuleEnabledAction(
  code: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const enabled = formData.get("enabled") === "on";
  return runMutation(
    [`/compliance-rules`, `/compliance-rules/${encodeURIComponent(code)}`],
    (token) => setComplianceRuleEnabled(token, code, enabled),
    { authorize: hasAdminSystem, okKey: "toast.complianceRuleSaved" });
}
