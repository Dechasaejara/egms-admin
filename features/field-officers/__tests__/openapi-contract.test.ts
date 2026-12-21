import { describe, expect, it } from "vitest";
import {
  FIELD_OFFICER_LIST_STATUSES,
  createFieldOfficerInputSchema,
  fieldOfficerListStatusSchema,
  patchFieldOfficerStatusInputSchema,
} from "@/features/field-officers/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("field officers vs OpenAPI", () => {
  it("locks UpdateFieldOfficerStatusDto.status", () => {
    const expected = OPENAPI_ENUMS["UpdateFieldOfficerStatusDto.status"];
    expect(expected).toEqual(["ACTIVE", "ON_LEAVE", "SUSPENDED", "DEACTIVATED"]);
    expect([...FIELD_OFFICER_LIST_STATUSES]).toEqual(expected);
    expect(fieldOfficerListStatusSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateFieldOfficerDto", createFieldOfficerInputSchema],
    ["UpdateFieldOfficerStatusDto", patchFieldOfficerStatusInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it.each(["LOCKED", "INACTIVE", "ARCHIVED", "DISABLED", "PENDING"])(
    "rejects undocumented status %s",
    (status) => {
      expect(
        patchFieldOfficerStatusInputSchema.safeParse({ status }).success,
      ).toBe(false);
    },
  );
});
