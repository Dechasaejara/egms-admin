import { describe, expect, it } from "vitest";
import { normalizeAdminDashboard } from "@/lib/dashboard"; // pragma: allowlist secret

describe("normalizeAdminDashboard route hints", () => { // pragma: allowlist secret
  it("maps stamp order metrics to /stamps/orders", () => {
    const model = normalizeAdminDashboard({ // pragma: allowlist secret
      stampOrders: 12,
      pendingStampOrders: 3,
    });
    const orderMetrics = model.metrics.filter((metric) =>
      /stamp.?order|order/i.test(metric.key),
    );
    expect(orderMetrics.length).toBeGreaterThan(0);
    for (const metric of orderMetrics) {
      expect(metric.href).toBe("/stamps/orders");
    }
  });
});
