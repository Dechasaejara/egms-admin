import { describe, expect, it } from "vitest";
import {
  OVERVIEW_STAMP_FETCH_CONCURRENCY,
  OVERVIEW_STAMP_ORG_MAX_JOBS,
  overviewStampListHref,
  overviewStampOrgJobCount,
  overviewStampRowsFromAdminInventory,
  overviewStampShare,
  overviewStampStatuses,
  parseOverviewStampDomain,
  parseOverviewStampStatus,
} from "@/features/overview/overview-stamp-dashboard-params";

describe("parseOverviewStampDomain", () => {
  it("defaults to inventory", () => {
    expect(parseOverviewStampDomain(undefined)).toBe("inventory");
    expect(parseOverviewStampDomain("nope")).toBe("inventory");
    expect(parseOverviewStampDomain("orders")).toBe("orders");
    expect(parseOverviewStampDomain("RETURNS")).toBe("returns");
  });
});

describe("parseOverviewStampStatus", () => {
  it("parses per-domain enums", () => {
    expect(parseOverviewStampStatus("inventory", "ISSUED")).toBe("ISSUED");
    expect(parseOverviewStampStatus("orders", "SUBMITTED")).toBe("SUBMITTED");
    expect(parseOverviewStampStatus("returns", "RETURNED")).toBe("RETURNED");
    expect(parseOverviewStampStatus("inventory", "NOPE")).toBeUndefined();
  });
});

describe("overviewStampStatuses", () => {
  it("returns domain lists", () => {
    expect(overviewStampStatuses("inventory")).toContain("IN_MARKET");
    expect(overviewStampStatuses("orders")).toContain("APPROVED");
    expect(overviewStampStatuses("returns")).toContain("RETURN_REQUESTED");
  });
});

describe("overviewStampListHref", () => {
  it("builds inventory, orders, and returns links", () => {
    expect(
      overviewStampListHref({
        organizationId: "org-1",
        domain: "inventory",
        status: "ISSUED",
      }),
    ).toBe("/inventory?organizationId=org-1&status=ISSUED");
    expect(
      overviewStampListHref({
        organizationId: "org-1",
        domain: "orders",
        status: "DRAFT",
      }),
    ).toBe("/stamps/orders?organizationId=org-1&status=DRAFT");
    expect(
      overviewStampListHref({
        organizationId: "org-1",
        domain: "returns",
      }),
    ).toBe("/inventory?organizationId=org-1&view=returns");
    expect(
      overviewStampListHref({
        organizationId: "all",
        domain: "inventory",
      }),
    ).toBe("/inventory?organizationId=all");
  });
});

describe("overviewStampShare", () => {
  it("returns one-decimal percent of domain total", () => {
    expect(overviewStampShare(25, 100)).toBe(25);
    expect(overviewStampShare(1, 3)).toBe(33.3);
    expect(overviewStampShare(0, 0)).toBe(0);
  });
});

describe("overview stamp fetch bounds", () => {
  it("caps org-scoped jobs at 3 domains plus optional status", () => {
    expect(overviewStampOrgJobCount(false)).toBe(3);
    expect(overviewStampOrgJobCount(true)).toBe(4);
    expect(OVERVIEW_STAMP_ORG_MAX_JOBS).toBe(4);
    expect(OVERVIEW_STAMP_FETCH_CONCURRENCY).toBeLessThanOrEqual(3);
  });
});

describe("overviewStampRowsFromAdminInventory", () => {
  it("maps flat status counts", () => {
    expect(
      overviewStampRowsFromAdminInventory({
        stampInventory: { ISSUED: 10, AFFIXED: 5, ACTIVATED: 0 },
      }),
    ).toEqual([
      { status: "ISSUED", count: 10 },
      { status: "AFFIXED", count: 5 },
      { status: "ACTIVATED", count: 0 },
    ]);
  });

  it("maps nested byStatus maps", () => {
    expect(
      overviewStampRowsFromAdminInventory({
        stampInventory: { byStatus: { IN_MARKET: 3, RECALLED: 1 } },
      }),
    ).toEqual([
      { status: "IN_MARKET", count: 3 },
      { status: "RECALLED", count: 1 },
    ]);
  });

  it("returns empty when inventory missing", () => {
    expect(overviewStampRowsFromAdminInventory({})).toEqual([]);
  });
});
