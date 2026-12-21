import { describe, expect, it } from "vitest";
import {
  UID_COMPONENT_TYPES,
  createUidPolicyInputSchema,
  generateUidBatchInputSchema,
  previewUidPolicyInputSchema,
  uidComponentInputSchema,
  uidComponentTypeSchema,
} from "@/features/uid-policies/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("UID policies vs OpenAPI", () => {
  it("locks UidComponentDto.type", () => {
    const expected = OPENAPI_ENUMS["UidComponentDto.type"];
    expect(expected).toEqual([
      "FIXED_TEXT",
      "ORGANIZATION_CODE",
      "PRODUCT_CODE",
      "MARKING_TYPE_CODE",
      "FACILITY_CODE",
      "DATE",
      "SEQUENCE",
      "CHECK_DIGIT",
    ]);
    expect([...UID_COMPONENT_TYPES]).toEqual(expected);
    expect(uidComponentTypeSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateUidPolicyDto", createUidPolicyInputSchema],
    ["UidComponentDto", uidComponentInputSchema],
    ["PreviewUidPolicyDto", previewUidPolicyInputSchema],
    ["GenerateUidBatchDto", generateUidBatchInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it.each(["BATCH_CODE", "RANDOM", "PREFIX", "CHECKSUM"])(
    "rejects undocumented component type %s",
    (type) => {
      expect(
        uidComponentInputSchema.safeParse({ position: 1, type }).success,
      ).toBe(false);
    },
  );

  it("accepts a positive integer or the literal max for GenerateUidBatchDto.quantity", () => {
    const base = { stampBatchId: "b1" };
    expect(generateUidBatchInputSchema.safeParse({ ...base, quantity: 5 }).success).toBe(true);
    expect(generateUidBatchInputSchema.safeParse({ ...base, quantity: "max" }).success).toBe(true);
    expect(generateUidBatchInputSchema.safeParse({ ...base, quantity: 0 }).success).toBe(false);
    expect(generateUidBatchInputSchema.safeParse({ ...base, quantity: "all" }).success).toBe(false);
  });
});
