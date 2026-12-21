import { describe, expect, it } from "vitest";
import {
  FACILITY_TYPES,
  completeProductionRunInputSchema,
  createFacilityInputSchema,
  createFacilityWarehouseInputSchema,
  createProductionLineInputSchema,
  createProductionRunInputSchema,
  facilityTypeSchema,
  updateFacilityInputSchema,
  updateProductionLineInputSchema,
  updateProductionRunInputSchema,
} from "@/features/facilities/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("facilities vs OpenAPI", () => {
  it("locks CreateFacilityDto.type", () => {
    const expected = OPENAPI_ENUMS["CreateFacilityDto.type"];
    expect(expected).toEqual([
      "MANUFACTURING",
      "WAREHOUSE",
      "IMPORT_POINT",
      "EXPORT_POINT",
      "CUSTOMS",
      "DISTRIBUTION",
      "RETAIL",
      "OFFICE",
      "OTHER",
    ]);
    expect([...FACILITY_TYPES]).toEqual(expected);
    expect(facilityTypeSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateFacilityDto", createFacilityInputSchema],
    ["CreateFacilityWarehouseDto", createFacilityWarehouseInputSchema],
    ["UpdateFacilityDto", updateFacilityInputSchema],
    ["CreateProductionLineDto", createProductionLineInputSchema],
    ["UpdateProductionLineDto", updateProductionLineInputSchema],
    ["CreateProductionRunDto", createProductionRunInputSchema],
    ["UpdateProductionRunDto", updateProductionRunInputSchema],
    ["CompleteProductionRunDto", completeProductionRunInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it.each(["LICENSE", "FACTORY", "PORT", "IMPORT", "EXPORT"])(
    "rejects undocumented facility type %s",
    (type) => {
      expect(facilityTypeSchema.safeParse(type).success).toBe(false);
    },
  );

  it("rejects update fields UpdateFacilityDto does not define", () => {
    for (const key of ["type", "regionId", "organizationId", "status"]) {
      expect(
        updateFacilityInputSchema.safeParse({ nameEn: "A", [key]: "x" }).success,
      ).toBe(false);
    }
  });
});
