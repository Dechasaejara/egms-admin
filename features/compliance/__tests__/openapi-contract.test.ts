import { describe, expect, it } from "vitest";
import {
  COMPLIANCE_SEVERITIES,
  SUSPICIOUS_REPORT_LIST_STATUSES,
  assignComplianceCaseInputSchema,
  closeComplianceCaseInputSchema,
  complianceSeveritySchema,
  resolveComplianceCaseInputSchema,
  suspiciousReportUpdateStatusSchema,
  updateSuspiciousReportInputSchema,
} from "@/features/compliance/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("compliance vs OpenAPI", () => {
  it("locks UpdateSuspiciousReportDto.status", () => {
    const expected = OPENAPI_ENUMS["UpdateSuspiciousReportDto.status"];
    expect(expected).toEqual([
      "RECEIVED",
      "TRIAGED",
      "LINKED_TO_CASE",
      "RESOLVED",
      "DISMISSED",
    ]);
    expect([...SUSPICIOUS_REPORT_LIST_STATUSES]).toEqual(expected);
    expect(suspiciousReportUpdateStatusSchema.options).toEqual(expected);
  });

  it("locks UpsertComplianceRuleDto.severity", () => {
    const expected = OPENAPI_ENUMS["UpsertComplianceRuleDto.severity"];
    expect(expected).toEqual(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
    expect([...COMPLIANCE_SEVERITIES]).toEqual(expected);
    expect(complianceSeveritySchema.options).toEqual(expected);
  });

  it.each([
    ["AssignComplianceCaseDto", assignComplianceCaseInputSchema],
    ["ResolveComplianceCaseDto", resolveComplianceCaseInputSchema],
    ["CloseComplianceCaseDto", closeComplianceCaseInputSchema],
    ["UpdateSuspiciousReportDto", updateSuspiciousReportInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it.each(["OPEN", "CLOSED", "UNDER_REVIEW", "ESCALATED", "NEW"])(
    "rejects undocumented suspicious-report status %s",
    (status) => {
      expect(
        updateSuspiciousReportInputSchema.safeParse({ status }).success,
      ).toBe(false);
    },
  );
});
