import { describe, expect, it } from "vitest";
import {
  ANALYTICS_METRIC_CODES,
  OVERVIEW_HERO_TREND_DAYS,
  OVERVIEW_HERO_TREND_METRIC,
  OVERVIEW_STAMP_COUNT_LIMIT,
  OVERVIEW_STAMP_COUNT_PAGE,
  OVERVIEW_STAMP_DOMAINS,
  OVERVIEW_URL_QUERY_KEYS,
  STAMP_LIST_STATUSES,
  STAMP_ORDER_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
  adminDashboardPayloadSchema,
  overviewHeroTrendMetricSchema,
  overviewHeroTrendQuerySchema,
  overviewInventoryStatusSchema,
  overviewOrderStatusSchema,
  overviewReturnStatusSchema,
  overviewStampCountQuerySchema,
  overviewStampDomainSchema,
  overviewUrlQuerySchema,
  parseOverviewHeroTrendQuery,
  parseOverviewStampCountQuery,
  parseOverviewStampDomain,
  parseOverviewStampStatus,
  parseOverviewUrlQuery,
  safeParseAdminDashboardPayload,
  safeParseOverviewHeroTrendQuery,
  safeParseOverviewStampCountQuery,
  safeParseOverviewUrlQuery,
} from "@/features/overview/schemas";

const CONTRACT_OVERVIEW_URL_KEYS = [
  "organizationId",
  "stampsDomain",
  "stampsStatus",
] as const;

const CONTRACT_OVERVIEW_STAMP_DOMAINS = [
  "inventory",
  "orders",
  "returns",
] as const;

const CONTRACT_INVENTORY_STATUSES = [
  "ISSUED",
  "ALLOCATED",
  "DELIVERED",
  "AFFIXED",
  "ACTIVATED",
  "IN_MARKET",
  "QUARANTINED",
  "RECALLED",
  "SEIZED",
  "DESTROYED",
  "REVOKED",
  "CANCELLED",
  "PULLED",
] as const;

const CONTRACT_ORDER_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "PAYMENT_VERIFIED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

const CONTRACT_RETURN_STATUSES = [
  "RETURN_REQUESTED",
  "RETURNED",
  "REJECTED",
  "CANCELLED",
] as const;

const CONTRACT_HERO_TREND_METRICS = [
  "verification.count",
  "verification.invalid_rate",
  "stamp.activated.count",
  "compliance.open_alerts",
  "compliance.open_cases",
  "org.active.count",
] as const;

const UNDOCUMENTED_STAMP_DOMAINS = [
  "stamps",
  "inventory-all",
  "batches",
  "kpis",
] as const;

const UNDOCUMENTED_INVENTORY_STATUSES = [
  "DRAFT",
  "APPROVED",
  "ACTIVE",
  "PENDING",
  "RETURNED",
] as const;

const UNDOCUMENTED_ORDER_STATUSES = [
  "PENDING",
  "ACTIVE",
  "ISSUED",
  "CLOSED",
  "OPEN",
] as const;

const UNDOCUMENTED_RETURN_STATUSES = [
  "DRAFT",
  "APPROVED",
  "ISSUED",
  "PENDING",
  "IN_MARKET",
] as const;

describe("overview URL query keys", () => {
  it("locks the live `/` search params", () => {
    expect([...OVERVIEW_URL_QUERY_KEYS]).toEqual([...CONTRACT_OVERVIEW_URL_KEYS]);
  });
});

describe("overview stamp domain schema", () => {
  it("locks stampsDomain values used by the overview stamp panel", () => {
    expect(overviewStampDomainSchema.options).toEqual([
      ...CONTRACT_OVERVIEW_STAMP_DOMAINS,
    ]);
    expect([...OVERVIEW_STAMP_DOMAINS]).toEqual([
      ...CONTRACT_OVERVIEW_STAMP_DOMAINS,
    ]);
  });

  it.each(CONTRACT_OVERVIEW_STAMP_DOMAINS)(
    "accepts documented domain %s",
    (domain) => {
      expect(overviewStampDomainSchema.parse(domain)).toBe(domain);
    },
  );

  it.each(UNDOCUMENTED_STAMP_DOMAINS)(
    "rejects undocumented domain %s",
    (domain) => {
      expect(overviewStampDomainSchema.safeParse(domain).success).toBe(false);
    },
  );
});

describe("overview inventory status schema", () => {
  it("locks GET …/stamps status values used by overview", () => {
    expect(overviewInventoryStatusSchema.options).toEqual([
      ...CONTRACT_INVENTORY_STATUSES,
    ]);
    expect([...STAMP_LIST_STATUSES]).toEqual([...CONTRACT_INVENTORY_STATUSES]);
  });

  it.each(CONTRACT_INVENTORY_STATUSES)(
    "accepts documented inventory status %s",
    (status) => {
      expect(overviewInventoryStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_INVENTORY_STATUSES)(
    "rejects undocumented inventory status %s",
    (status) => {
      expect(overviewInventoryStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("overview order status schema", () => {
  it("locks GET …/stamp-orders status values used by overview", () => {
    expect(overviewOrderStatusSchema.options).toEqual([
      ...CONTRACT_ORDER_STATUSES,
    ]);
    expect([...STAMP_ORDER_LIST_STATUSES]).toEqual([...CONTRACT_ORDER_STATUSES]);
  });

  it.each(CONTRACT_ORDER_STATUSES)(
    "accepts documented order status %s",
    (status) => {
      expect(overviewOrderStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_ORDER_STATUSES)(
    "rejects undocumented order status %s",
    (status) => {
      expect(overviewOrderStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("overview return status schema", () => {
  it("locks GET …/stamp-returns status values used by overview", () => {
    expect(overviewReturnStatusSchema.options).toEqual([
      ...CONTRACT_RETURN_STATUSES,
    ]);
    expect([...STAMP_RETURN_LIST_STATUSES]).toEqual([
      ...CONTRACT_RETURN_STATUSES,
    ]);
  });

  it.each(CONTRACT_RETURN_STATUSES)(
    "accepts documented return status %s",
    (status) => {
      expect(overviewReturnStatusSchema.parse(status)).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_RETURN_STATUSES)(
    "rejects undocumented return status %s",
    (status) => {
      expect(overviewReturnStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("parseOverviewUrlQuery", () => {
  it("defaults stampsDomain to inventory and drops empty params", () => {
    expect(parseOverviewUrlQuery({})).toEqual({
      organizationId: undefined,
      stampsDomain: "inventory",
      stampsStatus: undefined,
    });
  });

  it("forwards live `/` params and first array values", () => {
    expect(
      parseOverviewUrlQuery({
        organizationId: ["org_1"],
        stampsDomain: "ORDERS",
        stampsStatus: "submitted",
      }),
    ).toEqual({
      organizationId: "org_1",
      stampsDomain: "orders",
      stampsStatus: "SUBMITTED",
    });
  });

  it("keeps organizationId=all for the national overview scope", () => {
    expect(
      parseOverviewUrlQuery({
        organizationId: "all",
        stampsDomain: "returns",
        stampsStatus: "RETURNED",
      }),
    ).toEqual({
      organizationId: "all",
      stampsDomain: "returns",
      stampsStatus: "RETURNED",
    });
  });

  it("defaults undocumented stampsDomain to inventory", () => {
    expect(parseOverviewStampDomain("kpis")).toBe("inventory");
    expect(parseOverviewUrlQuery({ stampsDomain: "batches" }).stampsDomain).toBe(
      "inventory",
    );
  });

  it.each(UNDOCUMENTED_INVENTORY_STATUSES)(
    "drops undocumented inventory stampsStatus %s",
    (status) => {
      expect(parseOverviewStampStatus("inventory", status)).toBeUndefined();
      expect(
        parseOverviewUrlQuery({ stampsDomain: "inventory", stampsStatus: status })
          .stampsStatus,
      ).toBeUndefined();
    },
  );

  it.each(UNDOCUMENTED_ORDER_STATUSES)(
    "drops undocumented order stampsStatus %s",
    (status) => {
      expect(
        parseOverviewUrlQuery({ stampsDomain: "orders", stampsStatus: status })
          .stampsStatus,
      ).toBeUndefined();
    },
  );

  it.each(UNDOCUMENTED_RETURN_STATUSES)(
    "drops undocumented return stampsStatus %s",
    (status) => {
      expect(
        parseOverviewUrlQuery({ stampsDomain: "returns", stampsStatus: status })
          .stampsStatus,
      ).toBeUndefined();
    },
  );

  it("does not apply an inventory status to the orders domain", () => {
    expect(
      parseOverviewUrlQuery({
        stampsDomain: "orders",
        stampsStatus: "IN_MARKET",
      }).stampsStatus,
    ).toBeUndefined();
  });

  it("accepts a documented overview URL object", () => {
    expect(
      overviewUrlQuerySchema.parse({
        organizationId: "org_1",
        stampsDomain: "inventory",
        stampsStatus: "ISSUED",
      }),
    ).toEqual({
      organizationId: "org_1",
      stampsDomain: "inventory",
      stampsStatus: "ISSUED",
    });
    expect(safeParseOverviewUrlQuery({}).success).toBe(true);
  });
});

describe("overviewStampCountQuerySchema", () => {
  it("defaults count reads to page 1 and limit 1", () => {
    expect(OVERVIEW_STAMP_COUNT_PAGE).toBe(1);
    expect(OVERVIEW_STAMP_COUNT_LIMIT).toBe(1);
    expect(
      parseOverviewStampCountQuery({
        organizationId: "org_1",
        domain: "inventory",
      }),
    ).toEqual({
      organizationId: "org_1",
      domain: "inventory",
      status: undefined,
      page: 1,
      limit: 1,
      pageSize: 1,
    });
  });

  it.each(CONTRACT_INVENTORY_STATUSES)(
    "forwards documented inventory count status %s",
    (status) => {
      expect(
        overviewStampCountQuerySchema.parse({
          organizationId: "org_1",
          domain: "inventory",
          status: status.toLowerCase(),
        }),
      ).toMatchObject({ status, page: 1, limit: 1, pageSize: 1 });
    },
  );

  it.each(UNDOCUMENTED_INVENTORY_STATUSES)(
    "rejects undocumented inventory count status %s",
    (status) => {
      expect(
        safeParseOverviewStampCountQuery({
          organizationId: "org_1",
          domain: "inventory",
          status,
        }).success,
      ).toBe(false);
    },
  );

  it.each(UNDOCUMENTED_ORDER_STATUSES)(
    "rejects undocumented order count status %s",
    (status) => {
      expect(
        safeParseOverviewStampCountQuery({
          organizationId: "org_1",
          domain: "orders",
          status,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects a missing organizationId on count reads", () => {
    expect(
      safeParseOverviewStampCountQuery({ domain: "inventory" }).success,
    ).toBe(false);
  });
});

describe("overview hero trend query", () => {
  it("locks GET /analytics/trends metric codes and the live 30-day window", () => {
    expect(overviewHeroTrendMetricSchema.options).toEqual([
      ...CONTRACT_HERO_TREND_METRICS,
    ]);
    expect([...ANALYTICS_METRIC_CODES]).toEqual([
      ...CONTRACT_HERO_TREND_METRICS,
    ]);
    expect(OVERVIEW_HERO_TREND_METRIC).toBe("verification.count");
    expect(OVERVIEW_HERO_TREND_DAYS).toBe(30);
    expect(parseOverviewHeroTrendQuery({})).toEqual({
      metricCode: "verification.count",
      days: 30,
    });
  });

  it.each(CONTRACT_HERO_TREND_METRICS)(
    "accepts documented hero metric %s",
    (metricCode) => {
      expect(overviewHeroTrendMetricSchema.parse(metricCode)).toBe(metricCode);
      expect(
        overviewHeroTrendQuerySchema.parse({ metricCode, days: 30 }),
      ).toMatchObject({ metricCode, days: 30 });
    },
  );

  it.each(["tax.revenue", "stamp.issued.count", "overview.kpi"])(
    "rejects undocumented hero metric %s",
    (metricCode) => {
      expect(overviewHeroTrendMetricSchema.safeParse(metricCode).success).toBe(
        false,
      );
      expect(
        safeParseOverviewHeroTrendQuery({ metricCode }).success,
      ).toBe(false);
    },
  );
});

describe("adminDashboardPayloadSchema", () => {
  it("accepts documented GET /dashboard/admin fields already rendered", () => {
    const payload = {
      generatedAt: "2026-12-21T00:00:00.000Z",
      stampInventory: { ISSUED: 10, IN_MARKET: 4 },
      activeSessions: 3,
      failedBatches: [],
      recentUidPolicies: [],
      auditEvents: { total: 2 },
    };
    expect(adminDashboardPayloadSchema.parse(payload)).toMatchObject(payload);
    expect(safeParseAdminDashboardPayload(payload).success).toBe(true);
  });

  it("does not require fabricated KPI fields", () => {
    expect(adminDashboardPayloadSchema.parse({})).toEqual({});
  });
});
