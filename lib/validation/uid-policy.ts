import type { UidComponent } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

const COMPONENT_TOKENS: Record<string, string> = {
  ORGANIZATION_CODE: "ORG",
  PRODUCT_CODE: "PRODUCT",
  MARKING_TYPE_CODE: "MARKING",
  FACILITY_CODE: "FACILITY",
  DATE: "DATE",
  SEQUENCE: "SEQ",
  CHECK_DIGIT: "CHECK",
};

export function buildUidTemplateFromComponents(components: UidComponent[]): string {
  return components
    .map((component) => {
      if (component.type === "FIXED_TEXT") {
        return component.literalValue?.trim() ?? "";
      }
      const token = COMPONENT_TOKENS[component.type];
      return token ? `{${token}}` : "";
    })
    .join("");
}

const KNOWN_TOKENS = new Set(Object.values(COMPONENT_TOKENS));
const TEMPLATE_TOKEN_RE = /\{([A-Z]+)\}/g;

export type UidPolicyValidationIssue =
  | { code: "componentsRequired" }
  | { code: "invalidTemplate" }
  | { code: "invalidRegex" }
  | { code: "minMaxLength" }
  | { code: "segmentLiteralRequired"; index: number }
  | { code: "templateLiteralMissing"; index: number; literal: string }
  | { code: "templateMissingToken"; token: string }
  | { code: "templateUnknownToken"; token: string }
  | { code: "sequenceRequired" };

export type UidPolicyRuleInput = {
  template: string;
  components: UidComponent[];
  validationRegex?: string;
  minLength?: number;
  maxLength?: number;
};

function templateTokens(template: string) {
  return [...template.matchAll(TEMPLATE_TOKEN_RE)].map((match) => match[1]);
}

export function collectUidPolicyValidationIssues(
  input: UidPolicyRuleInput,
): UidPolicyValidationIssue[] {
  const issues: UidPolicyValidationIssue[] = [];
  const template = input.template.trim();
  const components = input.components;

  if (!components.length) {
    issues.push({ code: "componentsRequired" });
    return issues;
  }

  if (input.validationRegex) {
    try {
      RegExp(input.validationRegex);
    } catch {
      issues.push({ code: "invalidRegex" });
    }
  }

  if (
    input.minLength != null &&
    input.maxLength != null &&
    input.minLength > input.maxLength
  ) {
    issues.push({ code: "minMaxLength" });
  }

  const tokens = templateTokens(template);
  if (!tokens.length) {
    issues.push({ code: "invalidTemplate" });
  }

  for (const token of tokens) {
    if (!KNOWN_TOKENS.has(token)) {
      issues.push({ code: "templateUnknownToken", token });
    }
  }

  const expectedTokens: string[] = [];
  components.forEach((component, index) => {
    if (component.type === "FIXED_TEXT") {
      const literal = component.literalValue?.trim();
      if (!literal) {
        issues.push({ code: "segmentLiteralRequired", index: index + 1 });
        return;
      }
      if (!template.includes(literal)) {
        issues.push({ code: "templateLiteralMissing", index: index + 1, literal });
      }
      return;
    }

    const token = COMPONENT_TOKENS[component.type];
    if (token) {
      expectedTokens.push(token);
      if (!template.includes(`{${token}}`)) {
        issues.push({ code: "templateMissingToken", token });
      }
    }
  });

  if (!components.some((component) => component.type === "SEQUENCE")) {
    issues.push({ code: "sequenceRequired" });
  }

  return issues;
}

export function formatUidPolicyValidationIssue(
  issue: UidPolicyValidationIssue,
  locale: Locale,
): string {
  switch (issue.code) {
    case "componentsRequired":
      return t(locale, "validation.componentsRequired");
    case "invalidTemplate":
      return t(locale, "uid.invalidTemplate");
    case "invalidRegex":
      return t(locale, "uid.invalidRegex");
    case "minMaxLength":
      return t(locale, "validation.minMaxLength");
    case "segmentLiteralRequired":
      return t(locale, "uid.segmentLiteralRequired", { index: issue.index });
    case "templateLiteralMissing":
      return t(locale, "uid.templateLiteralMissing", {
        index: issue.index,
        literal: issue.literal,
      });
    case "templateMissingToken":
      return t(locale, "uid.templateMissingToken", { token: issue.token });
    case "templateUnknownToken":
      return t(locale, "uid.templateUnknownToken", { token: issue.token });
    case "sequenceRequired":
      return t(locale, "uid.sequenceRequired");
  }
}

export function validateUidPolicyRuleMessages(
  input: UidPolicyRuleInput,
  locale: Locale,
): string[] {
  return collectUidPolicyValidationIssues(input).map((issue) =>
    formatUidPolicyValidationIssue(issue, locale),
  );
}

export function isUidPolicyRuleError(message?: string) {
  if (!message) return false;
  const normalized = message.toLowerCase();
  return (
    normalized.includes("invalid uid serialization rule") ||
    normalized.includes("serialization rule")
  );
}
