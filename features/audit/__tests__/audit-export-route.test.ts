import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("audit export UI", () => {
  it("does not navigate the browser to the JSON export route", () => {
    const source = readFileSync(
      resolve("features/audit/components/AuditExportForm.tsx"),
      "utf8",
    );
    expect(source).toContain('fetch(`/api/audit-export?');
    expect(source).not.toContain('action="/api/audit-export"');
  });

  it("keeps export failures on the audit page", () => {
    const source = readFileSync(
      resolve("features/audit/components/AuditExportForm.tsx"),
      "utf8",
    );
    expect(source).toContain("ops.auditExportFailed");
    expect(source).toContain('role="alert"');
  });
});
