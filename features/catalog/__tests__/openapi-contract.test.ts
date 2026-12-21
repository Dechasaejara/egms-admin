import { describe, expect, it } from "vitest";
import {
  PACKAGING_LEVELS,
  PRODUCT_PACKAGING_STATUSES,
  PRODUCT_VARIANT_STATUSES,
  createPackagingInputSchema,
  createProductInputSchema,
  createVariantInputSchema,
  packagingLevelSchema,
  productPackagingStatusSchema,
  productVariantStatusSchema,
  updatePackagingInputSchema,
  updateProductInputSchema,
  updateVariantInputSchema,
} from "@/features/catalog/schemas";
import { OPENAPI_DTOS, OPENAPI_ENUMS } from "@/lib/test/openapi-contract";
import { expectSchemaMatchesDto } from "@/lib/test/openapi-helpers";

describe("catalog vs OpenAPI", () => {
  it("locks CreateProductPackagingDto.level", () => {
    const expected = OPENAPI_ENUMS["CreateProductPackagingDto.level"];
    expect(expected).toEqual([
      "UNIT",
      "PRIMARY_PACKAGE",
      "CASE",
      "CARTON",
      "PALLET",
      "MASTER_CARTON",
      "OTHER",
    ]);
    expect([...PACKAGING_LEVELS]).toEqual(expected);
    expect(packagingLevelSchema.options).toEqual(expected);
  });

  it("locks UpdateProductVariantDto.status", () => {
    const expected = OPENAPI_ENUMS["UpdateProductVariantDto.status"];
    expect(expected).toEqual([
      "DRAFT",
      "PENDING_APPROVAL",
      "ACTIVE",
      "SUSPENDED",
      "DISCONTINUED",
      "REJECTED",
    ]);
    expect([...PRODUCT_VARIANT_STATUSES]).toEqual(expected);
    expect(productVariantStatusSchema.options).toEqual(expected);
  });

  it("locks UpdateProductPackagingDto.status", () => {
    const expected = OPENAPI_ENUMS["UpdateProductPackagingDto.status"];
    expect(expected).toEqual([
      "ACTIVE",
      "INACTIVE",
      "SUSPENDED",
      "ARCHIVED",
      "DELETED",
    ]);
    expect([...PRODUCT_PACKAGING_STATUSES]).toEqual(expected);
    expect(productPackagingStatusSchema.options).toEqual(expected);
  });

  it.each([
    ["CreateProductDto", createProductInputSchema],
    ["UpdateProductDto", updateProductInputSchema],
    ["CreateProductVariantDto", createVariantInputSchema],
    ["UpdateProductVariantDto", updateVariantInputSchema],
    ["CreateProductPackagingDto", createPackagingInputSchema],
    ["UpdateProductPackagingDto", updatePackagingInputSchema],
  ] as const)("%s keys and required fields match the schema", (dto, schema) => {
    expectSchemaMatchesDto(schema, OPENAPI_DTOS[dto]);
  });

  it("does not accept exciseRate, which no product DTO defines", () => {
    const base = {
      organizationId: "o",
      goodsCategoryId: "g",
      nameEn: "A",
      nameAm: "አ",
      primaryUnitId: "u",
    };
    expect(createProductInputSchema.safeParse(base).success).toBe(true);
    expect(
      createProductInputSchema.safeParse({ ...base, exciseRate: 5 }).success,
    ).toBe(false);
    expect(
      updateProductInputSchema.safeParse({ exciseRate: 5 }).success,
    ).toBe(false);
  });

  it.each(["BOTTLE", "BOX", "SKID", "PRIMARY", "SECONDARY"])(
    "rejects undocumented packaging level %s",
    (level) => {
      expect(packagingLevelSchema.safeParse(level).success).toBe(false);
    },
  );

  it.each(["PENDING", "APPROVED", "INACTIVE", "ARCHIVED"])(
    "rejects undocumented variant status %s",
    (status) => {
      expect(productVariantStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});
