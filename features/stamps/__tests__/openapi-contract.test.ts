import { describe, expect, it } from "vitest";
import {
  STAMP_RETURN_REASON_CODES,
  STAMP_TRANSITION_KINDS,
  createStampOrderInputSchema,
  createStampReturnInputSchema,
  rejectStampReturnInputSchema,
  stampHoldInputSchema,
  stampIdsTransitionInputSchema,
  stampReasonInputSchema,
  stampReturnReasonCodeSchema,
} from "@/features/stamps/schemas";
import {
  OPENAPI_DTOS,
  OPENAPI_ENUMS,
  OPENAPI_STAMP_TRANSITION_PATHS,
} from "@/lib/test/openapi-contract";
import {
  expectSchemaMatchesDto,
  schemaKeys,
  schemaRequiredKeys,
} from "@/lib/test/openapi-helpers";

describe("stamps vs OpenAPI", () => {
  it("locks CreateStampReturnDto.reasonCode", () => {
    const expected = OPENAPI_ENUMS["CreateStampReturnDto.reasonCode"];
    expect(expected).toEqual([
      "UNUSED_SURPLUS",
      "DAMAGED_UNUSED",
      "PRINTING_DEFECT",
      "EXPIRED_UNUSED",
      "MISALIGNED",
      "WRONG_PRODUCT",
      "PRODUCT_DAMAGED",
      "PRODUCT_DESTROYED",
      "QUALITY_REJECT",
      "RECALL_UNSOLD",
    ]);
    expect([...STAMP_RETURN_REASON_CODES]).toEqual(expected);
    expect(stampReturnReasonCodeSchema.options).toEqual(expected);
  });

  it("locks every POST /stamps/{transition} path", () => {
    const expected = [
      ...OPENAPI_STAMP_TRANSITION_PATHS.StampTransitionDto,
      ...OPENAPI_STAMP_TRANSITION_PATHS.StampHoldDto,
    ].sort();
    expect([...STAMP_TRANSITION_KINDS].sort()).toEqual(expected);
  });

  it.each([
    ["StampTransitionDto", stampIdsTransitionInputSchema],
    ["StampHoldDto", stampHoldInputSchema],
    ["CreateStampReturnDto", createStampReturnInputSchema],
    ["RejectStampReturnDto", rejectStampReturnInputSchema],
    ["ReviewStampOrderDto", stampReasonInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it("matches CreateStampOrderDto and StampOrderItemDto", () => {
    const order = createStampOrderInputSchema.innerType();
    expect(schemaKeys(order)).toEqual(
      [...OPENAPI_DTOS.CreateStampOrderDto.properties].sort(),
    );
    expect(schemaRequiredKeys(order)).toEqual(
      [...OPENAPI_DTOS.CreateStampOrderDto.required].sort(),
    );
    const item = {
      productId: "p",
      markingTypeId: "m",
      requestedQty: 10,
      productionLineId: "l",
      productVariantId: "v",
    };
    expect(Object.keys(item).sort()).toEqual(
      [...OPENAPI_DTOS.StampOrderItemDto.properties].sort(),
    );
    expect(
      createStampOrderInputSchema.safeParse({
        organizationId: "o",
        facilityId: "f",
        items: [item],
      }).success,
    ).toBe(true);
    for (const required of OPENAPI_DTOS.StampOrderItemDto.required) {
      const { [required]: _omitted, ...partial } = item as Record<string, unknown>;
      expect(
        createStampOrderInputSchema.safeParse({
          organizationId: "o",
          facilityId: "f",
          items: [partial],
        }).success,
      ).toBe(false);
    }
  });

  it("requires reasonCode and reason on a return", () => {
    const base = {
      stampIds: ["s1"],
      organizationId: "o",
      reasonCode: "UNUSED_SURPLUS",
      reason: "left over",
    };
    expect(createStampReturnInputSchema.safeParse(base).success).toBe(true);
    const { reasonCode: _code, ...withoutCode } = base;
    expect(createStampReturnInputSchema.safeParse(withoutCode).success).toBe(false);
    expect(
      createStampReturnInputSchema.safeParse({ ...base, reasonCode: "OTHER" })
        .success,
    ).toBe(false);
  });

  it.each(["DAMAGED", "EXPIRED", "SURPLUS", "OTHER", "LOST"])(
    "rejects undocumented return reason code %s",
    (code) => {
      expect(stampReturnReasonCodeSchema.safeParse(code).success).toBe(false);
    },
  );
});
