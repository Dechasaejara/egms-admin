import { describe, expect, it } from "vitest";
import {
  buildOverviewLayout,
  preferLiveStampOperations,
  stampOperationsFromDashboard,
  stampOperationsFromDomainTotals,
} from "@/features/overview/overview-layout";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard"; // pragma: allowlist secret
import type { DashboardModel } from "@/lib/dashboard";

const extras: AdminDashboardExtras = { // pragma: allowlist secret
  failedBatches: [],
  recentUidPolicies: [],
};

describe("stampOperationsFromDashboard", () => {
  it("builds inventory/orders/returns from backend payload fields", () => {
    const ops = stampOperationsFromDashboard(
      {
        stampInventory: { ISSUED: 40, AFFIXED: 10 },
        stampOrders: 25,
        stampReturns: 5,
      },
      [],
      "all",
    );

    expect(ops).toEqual([
      {
        domain: "inventory",
        count: 50,
        share: 62.5,
        href: "/inventory?organizationId=all",
      },
      {
        domain: "orders",
        count: 25,
        share: 31.3,
        href: "/stamps/orders?organizationId=all",
      },
      {
        domain: "returns",
        count: 5,
        share: 6.3,
        href: "/inventory?organizationId=all&view=returns",
      },
    ]);
  });

  it("falls back to metric keys when payload maps are absent", () => {
    const ops = stampOperationsFromDashboard(
      {},
      [
        {
          id: "stampInventory",
          key: "stampInventory",
          value: 12,
          icon: "inventory",
          queue: false,
        },
        {
          id: "stampOrders",
          key: "stampOrders",
          value: 8,
          icon: "stamp",
          queue: false,
          href: "/stamps/orders",
        },
      ],
      "org-1",
    );

    expect(ops.map((row) => row.count)).toEqual([12, 8, 0]);
    expect(ops[0]?.href).toBe("/inventory?organizationId=org-1");
    expect(ops[1]?.href).toBe("/stamps/orders?organizationId=org-1");
  });
});

describe("stampOperationsFromDomainTotals", () => {
  it("maps domain totals into linked operation rows", () => {
    const ops = stampOperationsFromDomainTotals(
      { inventory: 10, orders: 5, returns: 5 },
      "org-9",
    );
    expect(ops.map((row) => row.share)).toEqual([50, 25, 25]);
    expect(ops[2]?.href).toBe("/inventory?organizationId=org-9&view=returns");
  });
});

describe("buildOverviewLayout", () => {
  it("splits metrics into hero, mini KPIs, and remaining summary", () => {
    const model: DashboardModel = {
      healthStatus: "UP",
      healthItems: [{ name: "gateway", status: "UP" }],
      metrics: [
        { id: "a", key: "users", value: 10, icon: "users", queue: false },
        { id: "b", key: "orgs", value: 4, icon: "org", queue: false },
        { id: "c", key: "products", value: 3, icon: "catalog", queue: false },
        { id: "d", key: "licenses", value: 2, icon: "license", queue: false },
        { id: "e", key: "facilities", value: 1, icon: "facility", queue: false },
        { id: "f", key: "pendingKyc", value: 7, icon: "audit", queue: true },
      ],
      series: [{ id: "users", key: "users", items: [{ name: "ACTIVE", value: 3 }] }],
    };

    const layout = buildOverviewLayout({
      model,
      extras: {
        ...extras,
        recentUidPolicies: [
          { id: "p1", code: "POL-1", nameEn: "Policy", status: "ACTIVE" },
        ],
      },
      stampOperations: stampOperationsFromDomainTotals(
        { inventory: 1, orders: 1, returns: 0 },
        "all",
      ),
    });

    expect(layout.hero?.id).toBe("f");
    expect(layout.miniMetrics.map((metric) => metric.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
    expect(layout.remainingMetrics.map((metric) => metric.id)).toEqual(["e"]);
    expect(layout.showRegistry).toBe(true);
    expect(layout.showSystemStatus).toBe(true);
    expect(layout.stampOperationsTotal).toBe(2);
    expect(layout.series).toHaveLength(1);
  });
});

describe("preferLiveStampOperations", () => {
  it("keeps dashboard-derived counts when org-scoped totals are zero", () => {
    const fallback = stampOperationsFromDashboard(
      { stampInventory: { ISSUED: 100 }, stampOrders: 20, stampReturns: 5 },
      [],
      "all",
    );
    const preferred = stampOperationsFromDomainTotals(
      { inventory: 0, orders: 0, returns: 0 },
      "org-1",
    );
    const merged = preferLiveStampOperations(preferred, fallback);
    expect(merged.map((row) => row.count)).toEqual([100, 20, 5]);
  });
});

describe("stampOperationsFromDashboard nested inventory", () => {
  it("sums byStatus nested inventory maps", () => {
    const ops = stampOperationsFromDashboard(
      { stampInventory: { byStatus: { ISSUED: 40, AFFIXED: 10 } } },
      [],
      "all",
    );
    expect(ops[0]?.count).toBe(50);
  });

  it("uses metric href fallbacks for stamp orders", () => {
    const ops = stampOperationsFromDashboard(
      {},
      [
        {
          id: "orders.total",
          key: "total",
          value: 1906,
          icon: "stamp",
          queue: false,
          href: "/stamps/orders",
        },
      ],
      "all",
    );
    expect(ops[1]?.count).toBe(1906);
  });
});
