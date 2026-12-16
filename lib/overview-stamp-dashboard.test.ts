import { describe, expect, it } from "vitest";
import {
  OVERVIEW_STAMP_ALL_ORGS_CAP,
  OVERVIEW_STAMP_FETCH_CONCURRENCY,
  overviewStampListHref,
  overviewStampShare,
  overviewStampStatuses,
  parseOverviewStampDomain,
  parseOverviewStampStatus,
} from "@/lib/overview-stamp-dashboard-params";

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
  it("keeps all-org fan-out and concurrency capped", () => {
    expect(OVERVIEW_STAMP_ALL_ORGS_CAP).toBeLessThanOrEqual(20);
    expect(OVERVIEW_STAMP_FETCH_CONCURRENCY).toBeLessThanOrEqual(3);
  });
});
