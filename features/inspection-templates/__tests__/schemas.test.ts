import { describe, expect, it } from "vitest";
import {
  INSPECTION_TEMPLATE_STATUSES,
  INSPECTION_TYPES,
  createInspectionTemplateInputSchema,
  inspectionTemplateStatusSchema,
  inspectionTypeSchema,
  listInspectionTemplatesQuerySchema,
  parseListInspectionTemplatesQuery,
  safeParseCreateInspectionTemplateInput,
  safeParseInspectionTemplate,
  safeParseListInspectionTemplatesQuery,
  safeParseUpdateInspectionTemplateInput,
} from "@/features/inspection-templates/schemas";

const CONTRACT_INSPECTION_TYPES = [
  "ROUTINE",
  "COMPLIANCE_FOLLOW_UP",
  "SUSPICIOUS_MARKING",
  "FACILITY_AUDIT",
] as const;
const UNDOCUMENTED_INSPECTION_TYPES = [
  "AUDIT",
  "RANDOM",
  "FOLLOW_UP",
  "ENFORCEMENT",
  "COMPLIANCE",
  "PRE_LICENSE",
  "SPECIAL",
] as const;
const CONTRACT_TEMPLATE_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "ARCHIVED",
  "DELETED",
] as const;
const UNDOCUMENTED_TEMPLATE_STATUSES = ["DRAFT", "PENDING", "RETIRED"] as const;

describe("inspection type schema", () => {
  it("locks documented INSPECTION_TYPES", () => {
    expect(inspectionTypeSchema.options).toEqual([...CONTRACT_INSPECTION_TYPES]);
    expect([...INSPECTION_TYPES]).toEqual([...CONTRACT_INSPECTION_TYPES]);
  });

  it.each(CONTRACT_INSPECTION_TYPES)("accepts documented type %s", (type) => {
    expect(inspectionTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_INSPECTION_TYPES)(
    "rejects undocumented type %s",
    (type) => {
      expect(inspectionTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("inspection template status schema", () => {
  it("locks documented template statuses", () => {
    expect(inspectionTemplateStatusSchema.options).toEqual([
      ...CONTRACT_TEMPLATE_STATUSES,
    ]);
    expect([...INSPECTION_TEMPLATE_STATUSES]).toEqual([
      ...CONTRACT_TEMPLATE_STATUSES,
    ]);
  });

  it.each(UNDOCUMENTED_TEMPLATE_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(inspectionTemplateStatusSchema.safeParse(status).success).toBe(
        false,
      );
    },
  );
});

describe("inspection template payloads", () => {
  const created = {
    code: "ROUTINE_DEFAULT",
    nameEn: "Routine",
    nameAm: "መደበኛ",
    inspectionType: "ROUTINE",
    checklist: [
      { code: "LABEL", labelEn: "Label intact", labelAm: "መለያ", required: true },
    ],
  };

  it("accepts documented create fields", () => {
    expect(createInspectionTemplateInputSchema.parse(created)).toMatchObject(
      created,
    );
  });

  it("rejects create input missing bilingual names", () => {
    expect(
      safeParseCreateInspectionTemplateInput({
        code: "ROUTINE_DEFAULT",
        nameEn: "Routine",
        inspectionType: "ROUTINE",
        checklist: [],
      }).success,
    ).toBe(false);
  });

  it("rejects undocumented update status", () => {
    expect(
      safeParseUpdateInspectionTemplateInput({ status: "DRAFT" }).success,
    ).toBe(false);
  });

  it("accepts every documented update status", () => {
    for (const status of CONTRACT_TEMPLATE_STATUSES) {
      expect(safeParseUpdateInspectionTemplateInput({ status }).success).toBe(true);
    }
  });

  it("rejects inspectionType on update because UpdateInspectionTemplateDto does not define it", () => {
    expect(
      safeParseUpdateInspectionTemplateInput({ inspectionType: "ROUTINE" }).success,
    ).toBe(false);
  });

  it("requires checklist on create", () => {
    const { checklist: _checklist, ...withoutChecklist } = created;
    expect(
      safeParseCreateInspectionTemplateInput(withoutChecklist).success,
    ).toBe(false);
  });

  it("parses a documented template record", () => {
    expect(
      safeParseInspectionTemplate({
        id: "tpl_1",
        nameEn: "Routine",
        inspectionType: "ROUTINE",
      }).success,
    ).toBe(true);
  });
});

describe("listInspectionTemplatesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListInspectionTemplatesQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit", () => {
    expect(
      listInspectionTemplatesQuerySchema.parse({ page: "3", pageSize: "10" }),
    ).toEqual({
      page: 3,
      limit: 10,
      pageSize: 10,
    });
  });

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListInspectionTemplatesQuery({ page: 0 }).success).toBe(
      false,
    );
    expect(safeParseListInspectionTemplatesQuery({ limit: 101 }).success).toBe(
      false,
    );
  });
});
