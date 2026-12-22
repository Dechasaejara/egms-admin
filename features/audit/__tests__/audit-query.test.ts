import { describe, expect, it } from "vitest";
import {
  AUDIT_MAX_RANGE_DAYS,
  auditRangeInclusiveDays,
  defaultAuditDateRange,
  isAuditDateRangeValid,
  isAuditListOffsetAllowed,
  parseAuditDateRange,
} from "@/features/audit/audit-query";

describe("audit-query", () => {
  it("defaults to a 31-day inclusive window", () => {
    const range = defaultAuditDateRange(new Date("2026-03-31T12:00:00.000Z"));
    expect(range.to).toBe("2026-03-31");
    expect(range.from).toBe("2026-03-01");
    expect(auditRangeInclusiveDays(range.from, range.to)).toBe(31);
  });

  it("parses explicit from/to", () => {
    expect(parseAuditDateRange({ from: "2026-01-01", to: "2026-01-10" })).toEqual({
      from: "2026-01-01",
      to: "2026-01-10",
    });
  });

  it("rejects ranges longer than 92 days", () => {
    expect(isAuditDateRangeValid("2026-01-01", "2026-04-05")).toBe(false);
    expect(isAuditDateRangeValid("2026-01-01", "2026-04-02")).toBe(true);
    expect(auditRangeInclusiveDays("2026-01-01", "2026-04-02")).toBe(AUDIT_MAX_RANGE_DAYS);
  });

  it("blocks deep pagination offsets", () => {
    expect(isAuditListOffsetAllowed(202, 10)).toBe(false);
    expect(isAuditListOffsetAllowed(201, 10)).toBe(true);
  });
});