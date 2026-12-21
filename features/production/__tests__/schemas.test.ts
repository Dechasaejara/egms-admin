import { describe, expect, it } from "vitest";
import {
  PRODUCTION_STAMP_ACTIONS,
  PRODUCTION_STAMP_STATUSES,
  listProductionQuerySchema,
  parseListProductionQuery,
  productionStampStatusSchema,
  safeParseListProductionQuery,
} from "@/features/production/schemas";

const CONTRACT_PRODUCTION_STAMP_STATUSES = ["DELIVERED", "AFFIXED"] as const;
const UNDOCUMENTED_PRODUCTION_STAMP_STATUSES = [
  "ISSUED",
  "ALLOCATED",
  "ACTIVATED",
  "IN_MARKET",
  "DRAFT",
  "CANCELLED",
] as const;

describe("production stamp status schema", () => {
  it("locks documented /production stamp statuses", () => {
    expect(productionStampStatusSchema.options).toEqual([
      ...CONTRACT_PRODUCTION_STAMP_STATUSES,
    ]);
    expect([...PRODUCTION_STAMP_STATUSES]).toEqual([
      ...CONTRACT_PRODUCTION_STAMP_STATUSES,
    ]);
    expect([...PRODUCTION_STAMP_ACTIONS]).toEqual(["affix", "activate"]);
  });

  it.each(CONTRACT_PRODUCTION_STAMP_STATUSES)(
    "accepts documented status %s",
    (status) => {
      expect(productionStampStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_PRODUCTION_STAMP_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(productionStampStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("listProductionQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListProductionQuery({})).toEqual({
      organizationId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it.each(CONTRACT_PRODUCTION_STAMP_STATUSES)(
    "forwards documented status %s",
    (status) => {
      expect(
        listProductionQuerySchema.parse({ status: status.toLowerCase() }),
      ).toMatchObject({ status, page: 1, limit: 20 });
    },
  );

  it.each(UNDOCUMENTED_PRODUCTION_STAMP_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(safeParseListProductionQuery({ status }).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListProductionQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListProductionQuery({ limit: 101 }).success).toBe(false);
  });
});
