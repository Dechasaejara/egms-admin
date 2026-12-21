import { describe, expect, it } from "vitest";
import {
  createExciseTariffInputSchema,
  exciseTariffSchema,
  exciseTariffStatusSchema,
  listExciseTariffsQuerySchema,
  parseListExciseTariffsQuery,
  safeParseCreateExciseTariffInput,
  safeParseListExciseTariffsQuery,
  safeParseUpdateExciseTariffInput,
  updateExciseTariffInputSchema,
} from "@/features/excise-tariffs/schemas";

const CONTRACT_EXCISE_TARIFF_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED", "ARCHIVED", "DELETED"] as const;
const UNDOCUMENTED_EXCISE_TARIFF_STATUSES = [
  "DRAFT",
  "PENDING",
  "ENABLED",
  "DISABLED",
] as const;

const documentedTariff = {
  id: "tariff_1",
  goodsCategoryId: "cat_beer",
  goodsCategory: {
    id: "cat_beer",
    code: "BEER",
    nameEn: "Beer",
    nameAm: "ቢራ",
  },
  rate: 0.3,
  effectiveFrom: "2026-01-01T00:00:00.000Z",
  effectiveTo: null,
  status: "ACTIVE",
};

describe("excise tariff status schema", () => {
  it("locks documented tariff status values used by admin forms", () => {
    expect(exciseTariffStatusSchema.options).toEqual([
      ...CONTRACT_EXCISE_TARIFF_STATUSES,
    ]);
  });

  it.each(CONTRACT_EXCISE_TARIFF_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(exciseTariffStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_EXCISE_TARIFF_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(exciseTariffStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("exciseTariffSchema", () => {
  it("parses a documented GET /admin/excise-tariffs payload", () => {
    expect(exciseTariffSchema.parse(documentedTariff)).toMatchObject(
      documentedTariff,
    );
  });

  it("rejects a tariff payload missing goodsCategoryId or rate", () => {
    expect(
      exciseTariffSchema.safeParse({
        id: "tariff_1",
        rate: 0.3,
      }).success,
    ).toBe(false);
    expect(
      exciseTariffSchema.safeParse({
        id: "tariff_1",
        goodsCategoryId: "cat_beer",
      }).success,
    ).toBe(false);
  });
});

describe("createExciseTariffInputSchema", () => {
  const validInput = {
    goodsCategoryId: "cat_beer",
    rate: 0.25,
    status: "ACTIVE" as const,
  };

  it("accepts documented create fields", () => {
    expect(createExciseTariffInputSchema.parse(validInput)).toMatchObject(
      validInput,
    );
  });

  it.each(["goodsCategoryId", "rate"] as const)(
    "rejects create input missing %s",
    (field) => {
      const input = { ...validInput };
      delete input[field];
      expect(createExciseTariffInputSchema.safeParse(input).success).toBe(false);
      expect(safeParseCreateExciseTariffInput(input).success).toBe(false);
    },
  );

  it.each(UNDOCUMENTED_EXCISE_TARIFF_STATUSES)(
    "rejects undocumented create status %s",
    (status) => {
      expect(
        safeParseCreateExciseTariffInput({ ...validInput, status }).success,
      ).toBe(false);
    },
  );
});

describe("updateExciseTariffInputSchema", () => {
  it.each(CONTRACT_EXCISE_TARIFF_STATUSES)(
    "accepts documented update status %s",
    (status) => {
      expect(updateExciseTariffInputSchema.parse({ status })).toMatchObject({
        status,
      });
    },
  );

  it.each(UNDOCUMENTED_EXCISE_TARIFF_STATUSES)(
    "rejects undocumented update status %s",
    (status) => {
      expect(safeParseUpdateExciseTariffInput({ status }).success).toBe(false);
    },
  );
});

describe("listExciseTariffsQuerySchema", () => {
  it("defaults includeInactive to false and accepts the documented flag", () => {
    expect(parseListExciseTariffsQuery({})).toEqual({ includeInactive: false });
    expect(
      listExciseTariffsQuerySchema.parse({ includeInactive: true }),
    ).toEqual({ includeInactive: true });
  });

  it.each(["page", "limit", "pageSize", "search", "status", "offset"])(
    "rejects undocumented list query %s because GET /admin/excise-tariffs is drained with apiListAll",
    (key) => {
      expect(
        safeParseListExciseTariffsQuery({ [key]: key === "page" ? 1 : "x" })
          .success,
      ).toBe(false);
    },
  );
});
