import { describe, expect, it } from "vitest";
import { INSPECTION_TYPES } from "@/lib/api/types";
import {
  INSPECTION_TEMPLATE_STATUSES,
  createInspectionTemplateInputSchema,
  inspectionTemplateItemInputSchema,
  inspectionTemplateStatusSchema,
  inspectionTypeSchema,
  updateInspectionTemplateInputSchema,
} from "@/features/inspection-templates/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("inspection templates vs OpenAPI", () => {
  it("locks CreateInspectionTemplateDto.inspectionType", () => {
    const expected = OPENAPI_ENUMS["CreateInspectionTemplateDto.inspectionType"];
    expect(expected).toEqual([
      "ROUTINE",
      "COMPLIANCE_FOLLOW_UP",
      "SUSPICIOUS_MARKING",
      "FACILITY_AUDIT",
    ]);
    expect([...INSPECTION_TYPES]).toEqual(expected);
    expect(inspectionTypeSchema.options).toEqual(expected);
  });

  it("locks UpdateInspectionTemplateDto.status", () => {
    const expected = OPENAPI_ENUMS["UpdateInspectionTemplateDto.status"];
    expect(expected).toEqual([
      "ACTIVE",
      "INACTIVE",
      "SUSPENDED",
      "ARCHIVED",
      "DELETED",
    ]);
    expect([...INSPECTION_TEMPLATE_STATUSES]).toEqual(expected);
    expect(inspectionTemplateStatusSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateInspectionTemplateDto", createInspectionTemplateInputSchema],
    ["UpdateInspectionTemplateDto", updateInspectionTemplateInputSchema],
    ["InspectionTemplateItemDto", inspectionTemplateItemInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it("rejects checklist items with a position field", () => {
    expect(
      inspectionTemplateItemInputSchema.safeParse({
        code: "C",
        labelEn: "En",
        labelAm: "አ",
        required: true,
        position: 1,
      }).success,
    ).toBe(false);
  });
});
