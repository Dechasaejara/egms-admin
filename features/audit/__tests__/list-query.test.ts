import { describe, expect, it } from "vitest";
import { parseAuditListUrlQuery } from "@/features/audit/list-query";

describe("audit list query", () => {
  it("parses from/to/organizationId/resourceType/action/page/pageSize", () => {
    expect(
      parseAuditListUrlQuery({
        from: "2026-01-01",
        to: "2026-01-31",
        organizationId: "org-1",
        resourceType: "ORGANIZATION",
        action: "UPDATE",
        page: "2",
        pageSize: "50",
      }),
    ).toEqual({
      from: "2026-01-01",
      to: "2026-01-31",
      organizationId: "org-1",
      resourceType: "ORGANIZATION",
      action: "UPDATE",
      page: 2,
      pageSize: 50,
    });
  });

  it("trims string filters and drops blanks", () => {
    const query = parseAuditListUrlQuery({
      organizationId: "  org-2  ",
      resourceType: "   ",
      action: "",
    });
    expect(query.organizationId).toBe("org-2");
    expect(query.resourceType).toBeUndefined();
    expect(query.action).toBeUndefined();
  });

  it("defaults to a bounded date window and first page", () => {
    const query = parseAuditListUrlQuery();
    expect(query.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(query.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(query.from <= query.to).toBe(true);
    expect(query.organizationId).toBeUndefined();
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it("falls back to the default window per missing bound", () => {
    const withFromOnly = parseAuditListUrlQuery({ from: "2026-02-01" });
    expect(withFromOnly.from).toBe("2026-02-01");
    expect(withFromOnly.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const withToOnly = parseAuditListUrlQuery({ to: "2026-02-10" });
    expect(withToOnly.to).toBe("2026-02-10");
  });

  it("uses the first value of repeated params", () => {
    expect(
      parseAuditListUrlQuery({ action: ["CREATE", "DELETE"] }).action,
    ).toBe("CREATE");
  });

  it("normalises invalid page and unsupported page size", () => {
    const query = parseAuditListUrlQuery({ page: "0", pageSize: "13" });
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it("does not forward undocumented keys", () => {
    const query = parseAuditListUrlQuery({ q: "x", search: "y", status: "OK" });
    expect(Object.keys(query).sort()).toEqual(
      [
        "action",
        "actorUserId",
        "from",
        "organizationId",
        "page",
        "pageSize",
        "resourceType",
        "to",
      ].sort(),
    );
  });

  it("parses live OpenAPI actorUserId", () => {
    expect(
      parseAuditListUrlQuery({ actorUserId: " user_1 " }).actorUserId,
    ).toBe("user_1");
  });
});
