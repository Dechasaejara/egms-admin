import { beforeEach, describe, expect, it, vi } from "vitest";

const apiPage = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api/client", () => ({
  apiPage,
  apiListAll: vi.fn(),
  apiRequest: vi.fn(),
}));

import { listDistributionPartnersForFeature } from "@/features/distribution/api";

function partners(count: number, status: string) {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index}`,
    code: `P${index}`,
    status,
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

describe("listDistributionPartnersForFeature", () => {
  beforeEach(() => {
    apiPage.mockReset();
  });

  it.each(["ACTIVE", "SUSPENDED", "ARCHIVED"])(
    "forwards status=%s with page + limit and keeps gateway rows and totals",
    async (status) => {
      apiPage.mockResolvedValue(
        pageOf([{ id: "a", code: "A", status: "ACTIVE" }], {
          totalItems: 37,
          totalPages: 2,
        }),
      );
      const result = await listDistributionPartnersForFeature("t", "org-1", {
        status,
        page: 1,
        limit: 20,
      });
      expect(apiPage).toHaveBeenCalledWith(
        "/organizations/org-1/distribution-partners",
        { token: "t", query: { status, page: 1, limit: 20 } },
      );
      expect(result.data).toHaveLength(1);
      expect(result.pageInfo.totalItems).toBe(37);
    },
  );

  it("rejects undocumented status values", async () => {
    await expect(
      listDistributionPartnersForFeature("t", "org-1", { status: "PAUSED" }),
    ).rejects.toThrow();
    expect(apiPage).not.toHaveBeenCalled();
  });

  it("slices an unpaged array without re-filtering by status", async () => {
    apiPage.mockResolvedValue(pageOf(partners(5, "SUSPENDED")));
    const result = await listDistributionPartnersForFeature("t", "org-1", {
      status: "ACTIVE",
      page: 2,
      limit: 2,
    });
    expect(result.data.map((row) => row.id)).toEqual(["p2", "p3"]);
    expect(result.pageInfo.totalItems).toBe(5);
    expect(result.pageInfo.currentPage).toBe(2);
  });

  it("does not slice a server-paged response", async () => {
    apiPage.mockResolvedValue(
      pageOf(partners(2, "ACTIVE"), { totalItems: 9, totalPages: 5, pageSize: 2 }),
    );
    const result = await listDistributionPartnersForFeature("t", "org-1", {
      limit: 2,
    });
    expect(result.data).toHaveLength(2);
    expect(result.pageInfo.totalItems).toBe(9);
  });
});
