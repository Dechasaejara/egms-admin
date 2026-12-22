import { describe, expect, it } from "vitest";
import { parseComplianceRulesListUrlQuery } from "@/features/compliance-rules/schemas";
import {
  complianceRuleCategorySchema,
  complianceRuleSchema,
  complianceRuleSeveritySchema,
  listComplianceRulesQuerySchema,
  parseListComplianceRulesQuery,
  safeParseListComplianceRulesQuery,
  safeParseSetComplianceRuleEnabledInput,
  safeParseUpsertComplianceRuleInput,
  setComplianceRuleEnabledInputSchema,
  upsertComplianceRuleInputSchema,
} from "@/features/compliance-rules/schemas";

const CONTRACT_RULE_CATEGORIES = [
  "VERIFICATION",
  "LICENSING",
  "STAMPS",
  "GENERAL",
] as const;

const UNDOCUMENTED_RULE_CATEGORIES = [
  "LICENSE",
  "STAMP",
  "OTHER",
  "ADMIN", // pragma: allowlist secret
] as const;

const CONTRACT_RULE_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
const UNDOCUMENTED_RULE_SEVERITIES = [
  "INFO",
  "WARNING",
  "SEVERE",
  "URGENT",
] as const;

const documentedRule = {
  code: "SCAN_SPIKE",
  name: "Scan spike",
  category: "VERIFICATION",
  severity: "HIGH",
  expression: { scanCountThreshold: 20 },
  enabled: true,
};

describe("compliance rule category schema", () => {
  it("locks live GET /admin/compliance-rules category values", () => { // pragma: allowlist secret
    expect(complianceRuleCategorySchema.options).toEqual([
      ...CONTRACT_RULE_CATEGORIES,
    ]);
  });

  it.each(CONTRACT_RULE_CATEGORIES)(
    "accepts documented category %s",
    (category) => {
      expect(complianceRuleCategorySchema.parse(category)).toBe(category);
    },
  );

  it.each(UNDOCUMENTED_RULE_CATEGORIES)(
    "rejects undocumented category %s",
    (category) => {
      expect(complianceRuleCategorySchema.safeParse(category).success).toBe(
        false,
      );
    },
  );
});

describe("compliance rule severity schema", () => {
  it("locks live rule form severity values", () => {
    expect(complianceRuleSeveritySchema.options).toEqual([
      ...CONTRACT_RULE_SEVERITIES,
    ]);
  });

  it.each(UNDOCUMENTED_RULE_SEVERITIES)(
    "rejects undocumented severity %s",
    (severity) => {
      expect(complianceRuleSeveritySchema.safeParse(severity).success).toBe(
        false,
      );
    },
  );
});

describe("complianceRuleSchema", () => {
  it("parses a documented GET /admin/compliance-rules payload", () => { // pragma: allowlist secret
    expect(complianceRuleSchema.parse(documentedRule)).toMatchObject(
      documentedRule,
    );
  });

  it("rejects a rule payload missing code", () => {
    expect(
      complianceRuleSchema.safeParse({ name: "Scan spike" }).success,
    ).toBe(false);
  });
});

describe("upsertComplianceRuleInputSchema", () => {
  const validInput = {
    code: "SCAN_SPIKE",
    name: "Scan spike",
    category: "VERIFICATION" as const,
    severity: "HIGH" as const,
    enabled: true,
  };

  it("accepts documented upsert fields", () => {
    expect(upsertComplianceRuleInputSchema.parse(validInput)).toMatchObject(
      validInput,
    );
  });

  it.each(["code", "name", "category"] as const)(
    "rejects upsert input missing %s",
    (field) => {
      const input = { ...validInput };
      delete input[field];
      expect(upsertComplianceRuleInputSchema.safeParse(input).success).toBe(
        false,
      );
      expect(safeParseUpsertComplianceRuleInput(input).success).toBe(false);
    },
  );

  it.each(["LICENSE", "STAMP", "OTHER"] as const)(
    "rejects undocumented upsert category %s",
    (category) => {
      expect(
        safeParseUpsertComplianceRuleInput({ ...validInput, category }).success,
      ).toBe(false);
    },
  );
});

describe("setComplianceRuleEnabledInputSchema", () => {
  it("accepts a boolean enabled flag for PATCH .../enabled", () => {
    expect(setComplianceRuleEnabledInputSchema.parse({ enabled: false })).toEqual(
      { enabled: false },
    );
  });

  it("rejects a missing enabled flag", () => {
    expect(safeParseSetComplianceRuleEnabledInput({}).success).toBe(false);
  });
});

describe("listComplianceRulesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListComplianceRulesQuery({})).toEqual({
      category: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listComplianceRulesQuerySchema.parse({
        category: "stamps",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      category: "STAMPS",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(CONTRACT_RULE_CATEGORIES)(
    "forwards documented list category %s",
    (category) => {
      expect(listComplianceRulesQuerySchema.parse({ category })).toMatchObject({
        category,
        page: 1,
        limit: 20,
      });
    },
  );

  it.each(UNDOCUMENTED_RULE_CATEGORIES)(
    "rejects undocumented list category %s",
    (category) => {
      expect(safeParseListComplianceRulesQuery({ category }).success).toBe(
        false,
      );
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListComplianceRulesQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListComplianceRulesQuery({ limit: 101 }).success).toBe(
      false,
    );
  });
});

describe("compliance rules list URL parser", () => {
  it("keeps a documented category and drops undocumented ones", () => {
    expect(
      parseComplianceRulesListUrlQuery({ category: "LICENSING" }),
    ).toMatchObject({
      category: "LICENSING",
      page: 1,
      pageSize: 20,
    });
    expect(
      parseComplianceRulesListUrlQuery({ category: "OTHER" }).category,
    ).toBeUndefined();
  });
});
