import { beforeEach, describe, expect, it, vi } from "vitest";

const apiPage = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/client", () => ({
  apiPage,
  apiListAll: vi.fn(),
  apiRequest: vi.fn(),
}));

import { listPaymentsForFeature } from "@/features/payments/api";

function payments(count: number, status: string) {
  return Array.from({ length: count }, (_, index) => ({
    id: `pay${index}`,
    status,
    organizationId: "org-other",
  }));
}

function pageOf(data: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    data,
    pageInfo: {
      currentPage: 1,
      pageSize: 20,
      totalPages: 1,
      totalItems: data.length,
      hasNextPage: false,
      hasPreviousPage: false,
      ...overrides,
    },
  };
}

describe("listPaymentsForFeature", () => {
  beforeEach(() => {
    apiPage.mockReset();
  });

  it.each(["PENDING", "PROCESSING", "FAILED", "SUCCESSFUL"])(
    "forwards status=%s and keeps gateway rows and totals",
    async (status) => {
      apiPage.mockResolvedValue(
        pageOf(payments(2, "PENDING"), { totalItems: 42, totalPages: 3 }),
      );
      const result = await listPaymentsForFeature(
        "t",
        { organizationId: "org-1", status, page: 1, limit: 20 },
        { national: false },
      );
      expect(apiPage).toHaveBeenCalledWith("/organizations/org-1/payments", {
        token: "t",
        query: {
          status,
          organizationId: undefined,
          page: 1,
          limit: 20,
        },
      });
      expect(result.data).toHaveLength(2);
      expect(result.pageInfo.totalItems).toBe(42);
    },
  );

  it("forwards organizationId as a query param on the national list", async () => {
    apiPage.mockResolvedValue(pageOf(payments(1, "FAILED")));
    const result = await listPaymentsForFeature(
      "t",
      { organizationId: "org-1", status: "FAILED" },
      { national: true },
    );
    expect(apiPage.mock.calls[0][1].query).toMatchObject({
      status: "FAILED",
      organizationId: "org-1",
      page: 1,
      limit: 20,
    });
    expect(result.data).toHaveLength(1);
  });

  it("rejects undocumented status values", async () => {
    await expect(
      listPaymentsForFeature("t", { organizationId: "org-1", status: "PAID" }),
    ).rejects.toThrow();
    expect(apiPage).not.toHaveBeenCalled();
  });

  it("slices an unpaged array without re-filtering by status", async () => {
    apiPage.mockResolvedValue(pageOf(payments(5, "PENDING")));
    const result = await listPaymentsForFeature("t", {
      organizationId: "org-1",
      status: "FAILED",
      page: 3,
      limit: 2,
    });
    expect(result.data.map((row) => row.id)).toEqual(["pay4"]);
    expect(result.pageInfo.totalItems).toBe(5);
  });
});
