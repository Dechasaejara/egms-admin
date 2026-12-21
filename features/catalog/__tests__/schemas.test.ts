import { describe, expect, it } from "vitest";
import {
  createPackagingInputSchema,
  createProductInputSchema,
  listProductsQuerySchema,
  packagingLevelSchema,
  parseListProductsQuery,
  productListStatusSchema,
  productSchema,
  safeParseCreateProductInput,
  safeParseListProductsQuery,
} from "@/features/catalog/schemas";

const CONTRACT_PRODUCT_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUSPENDED",
  "DISCONTINUED",
  "REJECTED",
] as const;

const STALE_PRODUCT_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPLICATION",
  "PENDING_VERIFICATION",
  "CLOSED",
  "APPROVED",
  "PENDING",
  "INACTIVE",
  "ARCHIVED",
  "REGISTERED",
] as const;

const CONTRACT_PACKAGING_LEVELS = [
  "UNIT",
  "PRIMARY_PACKAGE",
  "CASE",
  "CARTON",
  "PALLET",
  "MASTER_CARTON",
  "OTHER",
] as const;

const documentedProduct = {
  id: "prd_1",
  organizationId: "org_1",
  goodsCategoryId: "cat_1",
  nameEn: "Lager Beer",
  nameAm: "ላገር",
  status: "ACTIVE",
};

describe("product list status schema", () => {
  it("locks product lifecycle statuses from productActions/workflow", () => {
    expect(productListStatusSchema.options).toEqual([
      ...CONTRACT_PRODUCT_STATUSES,
    ]);
  });

  it.each(CONTRACT_PRODUCT_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(productListStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(STALE_PRODUCT_STATUSES)(
    "rejects stale or undocumented status %s",
    (status) => {
      expect(productListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("packaging level schema", () => {
  it("locks documented packaging levels", () => {
    expect(packagingLevelSchema.options).toEqual([...CONTRACT_PACKAGING_LEVELS]);
  });

  it.each(CONTRACT_PACKAGING_LEVELS)("accepts documented level %s", (level) => {
    expect(packagingLevelSchema.parse(level)).toBe(level);
  });

  it.each(["BOTTLE", "PACK", "INNER", "DISPLAY", "EACH"])(
    "rejects undocumented packaging level %s",
    (level) => {
      expect(packagingLevelSchema.safeParse(level).success).toBe(false);
    },
  );
});

describe("productSchema", () => {
  it("parses a documented Product payload", () => {
    expect(productSchema.parse(documentedProduct)).toMatchObject(
      documentedProduct,
    );
  });

  it("allows omitted optional nameAm and status", () => {
    expect(
      productSchema.parse({
        id: "prd_1",
        organizationId: "org_1",
        goodsCategoryId: "cat_1",
        nameEn: "Lager Beer",
      }),
    ).toMatchObject({
      id: "prd_1",
      nameEn: "Lager Beer",
    });
  });
});

describe("createProductInputSchema", () => {
  const validInput = {
    organizationId: "org_1",
    goodsCategoryId: "cat_1",
    nameEn: "Lager Beer",
    nameAm: "ላገር",
    primaryUnitId: "uom_1",
  };

  it("accepts the required create fields", () => {
    expect(createProductInputSchema.parse(validInput)).toMatchObject(validInput);
  });

  it.each([
    "organizationId",
    "goodsCategoryId",
    "nameEn",
    "nameAm",
    "primaryUnitId",
  ] as const)("rejects create input missing %s", (field) => {
    const input = { ...validInput };
    delete input[field];
    expect(createProductInputSchema.safeParse(input).success).toBe(false);
    expect(safeParseCreateProductInput(input).success).toBe(false);
  });
});

describe("createPackagingInputSchema", () => {
  it("accepts a documented packaging level", () => {
    expect(
      createPackagingInputSchema.parse({
        level: "CASE",
        code: "CS-12",
        unitsPerParent: 12,
      }),
    ).toMatchObject({
      level: "CASE",
      code: "CS-12",
    });
  });

  it("rejects undocumented packaging levels on create", () => {
    expect(
      createPackagingInputSchema.safeParse({
        level: "BOTTLE",
        code: "BTL-1",
      }).success,
    ).toBe(false);
  });
});

describe("listProductsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListProductsQuery({})).toEqual({
      organizationId: undefined,
      search: undefined,
      status: undefined,
      goodsCategoryId: undefined,
      variantStatus: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listProductsQuerySchema.parse({
        organizationId: "org_1",
        search: "  lager  ",
        status: "pending_approval",
        variantStatus: "active",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      search: "lager",
      status: "PENDING_APPROVAL",
      goodsCategoryId: undefined,
      variantStatus: "ACTIVE",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("forwards live OpenAPI variantStatus and rejects stale values", () => {
    expect(
      listProductsQuerySchema.parse({ variantStatus: "PENDING_APPROVAL" }),
    ).toMatchObject({ variantStatus: "PENDING_APPROVAL" });
    expect(
      safeParseListProductsQuery({ variantStatus: "SUBMITTED" }).success,
    ).toBe(false);
  });

  it("accepts pageSize as the UI alias for limit", () => {
    expect(
      listProductsQuerySchema.parse({
        page: 3,
        pageSize: 10,
      }),
    ).toMatchObject({
      page: 3,
      limit: 10,
      pageSize: 10,
    });
  });

  it("prefers limit when both limit and pageSize are sent", () => {
    expect(
      listProductsQuerySchema.parse({
        pageSize: 10,
        limit: 50,
      }),
    ).toMatchObject({
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(CONTRACT_PRODUCT_STATUSES)(
    "forwards documented list status %s",
    (status) => {
      expect(listProductsQuerySchema.parse({ status })).toMatchObject({
        status,
        page: 1,
        limit: 20,
      });
    },
  );

  it.each(STALE_PRODUCT_STATUSES)("rejects stale list status %s", (status) => {
    expect(safeParseListProductsQuery({ status }).success).toBe(false);
  });

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListProductsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListProductsQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListProductsQuery({ pageSize: 0 }).success).toBe(false);
  });
});
