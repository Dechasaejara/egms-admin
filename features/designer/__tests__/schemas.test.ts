import { describe, expect, it } from "vitest";
import {
  designerUrlQuerySchema,
  parseDesignerUrlQuery,
  safeParseDesignerUrlQuery,
} from "@/features/designer/schemas";

describe("designerUrlQuerySchema", () => {
  it("accepts documented studio URL params", () => {
    expect(
      designerUrlQuerySchema.parse({
        organizationId: "org_1",
        productId: "prod_1",
        productVariantId: "var_1",
        stampId: "stamp_1",
      }),
    ).toEqual({
      organizationId: "org_1",
      productId: "prod_1",
      productVariantId: "var_1",
      stampId: "stamp_1",
    });
  });

  it("parses URL search params and drops empty values", () => {
    expect(
      parseDesignerUrlQuery({
        organizationId: "org_1",
        productId: "  ",
        stampId: ["uid-1"],
      }),
    ).toEqual({
      organizationId: "org_1",
      productId: undefined,
      productVariantId: undefined,
      stampId: "uid-1",
    });
  });

  it("rejects empty documented keys", () => {
    expect(
      safeParseDesignerUrlQuery({ organizationId: "" }).success,
    ).toBe(false);
  });
});
