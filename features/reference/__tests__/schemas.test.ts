import { describe, expect, it } from "vitest";
import {
  adminReferenceResourceSchema,
  CATEGORY_API_RESOURCE,
  createCategoryInputSchema,
  listAdminReferenceQuerySchema,
  listCategoriesQuerySchema,
  parseListAdminReferenceQuery,
  parseListCategoriesQuery,
  referenceRecordStatusSchema,
  safeParseAdminReferenceResource,
  safeParseCreateCategoryInput,
  safeParseListAdminReferenceQuery,
  safeParseListCategoriesQuery,
  safeParseUpdateCategoryInput,
  updateCategoryInputSchema,
} from "@/features/reference/schemas";
import { ADMIN_REFERENCE_RESOURCES } from "@/lib/api/types";

const CONTRACT_ADMIN_REFERENCE_RESOURCES = [
  "regions",
  "zones",
  "woredas",
  "kebeles",
  "goods-categories",
  "marking-types",
  "units-of-measure",
  "languages",
  "ports",
] as const;

const UNDOCUMENTED_REFERENCE_RESOURCES = [
  "categories",
  "units",
  "goodsCategories",
  "geography",
  "languages-public",
  "excise-tariffs",
] as const;

const CONTRACT_RECORD_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED", "DELETED"] as const;
const UNDOCUMENTED_RECORD_STATUSES = [
  "DRAFT",
  "PENDING",
  "ENABLED",
] as const;

describe("admin reference resource schema", () => {
  it("locks documented GET /admin/reference/{resource} values", () => {
    expect(adminReferenceResourceSchema.options).toEqual([
      ...CONTRACT_ADMIN_REFERENCE_RESOURCES,
    ]);
    expect([...ADMIN_REFERENCE_RESOURCES]).toEqual([
      ...CONTRACT_ADMIN_REFERENCE_RESOURCES,
    ]);
    expect(CATEGORY_API_RESOURCE).toBe("goods-categories");
  });

  it.each(CONTRACT_ADMIN_REFERENCE_RESOURCES)(
    "accepts documented resource %s",
    (resource) => {
      expect(adminReferenceResourceSchema.parse(resource)).toBe(resource);
    },
  );

  it.each(UNDOCUMENTED_REFERENCE_RESOURCES)(
    "rejects undocumented resource %s",
    (resource) => {
      expect(safeParseAdminReferenceResource(resource).success).toBe(false);
    },
  );
});

describe("listAdminReferenceQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListAdminReferenceQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listAdminReferenceQuerySchema.parse({
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("accepts pageSize as the UI alias for limit", () => {
    expect(
      listAdminReferenceQuerySchema.parse({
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
      listAdminReferenceQuerySchema.parse({
        pageSize: 10,
        limit: 50,
      }),
    ).toMatchObject({
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListAdminReferenceQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListAdminReferenceQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListAdminReferenceQuery({ pageSize: 0 }).success).toBe(false);
  });

  it.each(["search", "status", "offset", "cursor", "includeInactive"])(
    "rejects undocumented list query %s",
    (key) => {
      expect(
        safeParseListAdminReferenceQuery({ [key]: "ACTIVE" }).success,
      ).toBe(false);
    },
  );
});

describe("listCategoriesQuerySchema", () => {
  it("uses the same page/limit contract as admin reference lists", () => {
    expect(parseListCategoriesQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
    expect(
      listCategoriesQuerySchema.parse({ page: 2, limit: 50 }),
    ).toMatchObject({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects undocumented category list filters", () => {
    expect(safeParseListCategoriesQuery({ search: "beer" }).success).toBe(false);
    expect(safeParseListCategoriesQuery({ status: "ACTIVE" }).success).toBe(
      false,
    );
  });
});

describe("category mutation schemas", () => {
  const validCreate = {
    code: "BEER",
    nameEn: "Beer",
    nameAm: "ቢራ",
  };

  it("accepts documented create fields for goods-categories", () => {
    expect(createCategoryInputSchema.parse(validCreate)).toMatchObject(
      validCreate,
    );
    expect(
      createCategoryInputSchema.parse({
        ...validCreate,
        parentId: "cat_parent",
        isExciseable: true,
        descriptionEn: "Malt beverages",
        status: "ACTIVE",
      }),
    ).toMatchObject({
      parentId: "cat_parent",
      isExciseable: true,
      status: "ACTIVE",
    });
  });

  it.each(["code", "nameEn", "nameAm"] as const)(
    "rejects create input missing %s",
    (field) => {
      const input = { ...validCreate };
      delete input[field];
      expect(createCategoryInputSchema.safeParse(input).success).toBe(false);
      expect(safeParseCreateCategoryInput(input).success).toBe(false);
    },
  );

  it.each(CONTRACT_RECORD_STATUSES)(
    "accepts documented category status %s",
    (status) => {
      expect(referenceRecordStatusSchema.parse(status)).toBe(status);
      expect(updateCategoryInputSchema.parse({ status })).toMatchObject({
        status,
      });
    },
  );

  it.each(UNDOCUMENTED_RECORD_STATUSES)(
    "rejects undocumented category status %s",
    (status) => {
      expect(referenceRecordStatusSchema.safeParse(status).success).toBe(false);
      expect(safeParseUpdateCategoryInput({ status }).success).toBe(false);
    },
  );
});
