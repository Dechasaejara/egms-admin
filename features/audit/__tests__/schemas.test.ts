import { describe, expect, it } from "vitest";
import { parseAuditListUrlQuery } from "@/features/audit/schemas";
import {
  AUDIT_LIST_LIMIT_DEFAULT,
  AUDIT_MAX_RANGE_DAYS,
  AUDIT_READ_PERMISSION,
  auditEventSchema,
  exportAuditEventsQuerySchema,
  listAuditEventsQuerySchema,
  parseListAuditEventsQuery,
  safeParseExportAuditEventsQuery,
  safeParseListAuditEventsQuery,
} from "@/features/audit/schemas";
import { canReadAdminAudit } from "@/lib/auth/permissions"; // pragma: allowlist secret
import type { AuthUser } from "@/lib/api/types";

const UNDOCUMENTED_LIST_FILTERS = [
  { status: "SUCCESS" },
  { outcome: "FAILURE" },
  { q: "login" },
  { correlationId: "corr_1" },
] as const;

describe("audit event schema", () => {
  it("parses a live GET /admin/audit-events row", () => { // pragma: allowlist secret
    expect(
      auditEventSchema.parse({
        id: "aud_1",
        action: "LOGIN",
        resourceType: "SESSION",
        outcome: "SUCCESS",
        actorUserId: "user_1",
      }),
    ).toMatchObject({ id: "aud_1", action: "LOGIN" });
  });

  it("rejects an audit payload missing id", () => {
    expect(auditEventSchema.safeParse({ action: "LOGIN" }).success).toBe(false);
  });
});

describe("listAuditEventsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListAuditEventsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
    expect(AUDIT_LIST_LIMIT_DEFAULT).toBe(20);
  });

  it("accepts documented live filters and mirrors limit onto pageSize", () => {
    expect(
      listAuditEventsQuerySchema.parse({
        organizationId: "org_1",
        from: "2026-01-01",
        to: "2026-01-31",
        resourceType: "SESSION",
        action: "LOGIN",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      from: "2026-01-01",
      to: "2026-01-31",
      resourceType: "SESSION",
      action: "LOGIN",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("forwards live OpenAPI actorUserId", () => {
    expect(
      listAuditEventsQuerySchema.parse({ actorUserId: "user_1" }),
    ).toMatchObject({ actorUserId: "user_1" });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented audit list filter %j",
    (filter) => {
      expect(safeParseListAuditEventsQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListAuditEventsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListAuditEventsQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("exportAuditEventsQuerySchema", () => {
  it("requires from and to", () => {
    expect(
      exportAuditEventsQuerySchema.parse({
        from: "2026-01-01",
        to: "2026-01-31",
        organizationId: "org_1",
      }),
    ).toMatchObject({ from: "2026-01-01", to: "2026-01-31" });
    expect(safeParseExportAuditEventsQuery({ from: "2026-01-01" }).success).toBe(
      false,
    );
  });

  it("rejects undocumented export filters", () => {
    expect(
      safeParseExportAuditEventsQuery({
        from: "2026-01-01",
        to: "2026-01-31",
        status: "SUCCESS",
      }).success,
    ).toBe(false);
  });
});

describe("audit list URL parser", () => {
  it("defaults page and pageSize and fills the date window", () => {
    const parsed = parseAuditListUrlQuery({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(20);
    expect(parsed.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(parsed.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("reads documented URL filters", () => {
    expect(
      parseAuditListUrlQuery({
        organizationId: "org_1",
        from: "2026-01-01",
        to: "2026-01-10",
        resourceType: "SESSION",
        action: "LOGIN",
        page: "3",
        pageSize: "50",
      }),
    ).toMatchObject({
      organizationId: "org_1",
      from: "2026-01-01",
      to: "2026-01-10",
      resourceType: "SESSION",
      action: "LOGIN",
      page: 3,
      pageSize: 50,
    });
  });
});

describe("audit permission and range locks", () => {
  it("locks /audit to admin:system", () => { // pragma: allowlist secret
    expect(AUDIT_READ_PERMISSION).toBe("admin:system"); // pragma: allowlist secret
    expect(AUDIT_MAX_RANGE_DAYS).toBe(92);
    const allowed = {
      permissions: ["admin:system"], // pragma: allowlist secret
    } as AuthUser;
    const denied = { permissions: ["broadcast:manage"] } as AuthUser;
    expect(canReadAdminAudit(allowed)).toBe(true); // pragma: allowlist secret
    expect(canReadAdminAudit(denied)).toBe(false); // pragma: allowlist secret
  });
});
