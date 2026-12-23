import { describe, expect, it } from "vitest";
import { dashboardFieldLabel, humanizeDashboardKey } from "@/lib/dashboard";
import { dashboardMetricTitle, dashboardOutcomeLabel } from "@/lib/dashboard-labels";

describe("humanizeDashboardKey", () => {
  it("splits camelCase and compact byOutcome keys", () => {
    expect(humanizeDashboardKey("byOutcome")).toMatch(/by\s+outcome/i);
    expect(humanizeDashboardKey("Byoutcome")).toMatch(/by\s+outcome/i);
    expect(humanizeDashboardKey("byoutcome")).toMatch(/by\s+outcome/i);
  });
});

describe("dashboardFieldLabel", () => {
  it("formats Byoutcome as By Outcome", () => {
    expect(dashboardFieldLabel("Byoutcome")).toBe("By Outcome");
    expect(dashboardFieldLabel("byOutcome")).toBe("By Outcome");
  });
});

describe("dashboardMetricTitle", () => {
  it("does not render bare Total when path has a domain parent", () => {
    const title = dashboardMetricTitle("en", {
      id: "stampOrders.total",
      key: "total",
    });
    expect(title.toLowerCase()).not.toBe("total");
    expect(title.toLowerCase()).toContain("stamp");
  });

  it("formats audit events by outcome with spaced leaf", () => {
    const title = dashboardMetricTitle("en", {
      id: "auditEvents.Byoutcome",
      key: "Byoutcome",
    });
    expect(title).toMatch(/By outcome/i);
  });
});

describe("dashboardOutcomeLabel", () => {
  it("humanizes compact outcome keys", () => {
    expect(dashboardOutcomeLabel("en", "Byoutcome")).toMatch(/By outcome/i);
  });
});
