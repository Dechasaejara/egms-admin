import { describe, expect, it } from "vitest";
import { parseSystemConfigListUrlQuery } from "@/features/system-config/schemas";
import {
  KNOWN_SYSTEM_CONFIG_KEYS,
  SYSTEM_CONFIG_ADMIN_PERMISSION, // pragma: allowlist secret
  configRevisionSchema,
  listSystemConfigQuerySchema,
  parseListSystemConfigQuery,
  safeParseConfigRevision,
  safeParseListSystemConfigQuery,
  safeParseSystemConfig,
  safeParseUpsertSystemConfigInput,
  systemConfigSchema,
} from "@/features/system-config/schemas";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_KNOWN_KEYS = [
  "maintenance.mode",
  "retention.auditDays",
  "retention.verificationDays",
  "retention.notificationDays",
  "business.stampOrder",
  "business.licensing",
  "business.compliance",
  "business.stampAccounting",
  "ops.dotcode",
] as const;

const UNDOCUMENTED_LIST_FILTERS = [
  { environment: "default" },
  { key: "maintenance.mode" },
  { q: "retention" },
  { isSensitive: true },
] as const;

describe("system config schema", () => {
  it("parses a live GET /admin/system-config row", () => { // pragma: allowlist secret
    expect(
      systemConfigSchema.parse({
        key: "maintenance.mode",
        environment: "default",
        isSensitive: false,
        version: 2,
      }),
    ).toMatchObject({ key: "maintenance.mode", version: 2 });
  });

  it("rejects a config payload missing key", () => {
    expect(safeParseSystemConfig({ environment: "default" }).success).toBe(
      false,
    );
  });
});

describe("config revision schema", () => {
  it("parses a live revision row", () => {
    expect(
      configRevisionSchema.parse({
        version: 3,
        createdAt: "2026-12-01T00:00:00.000Z",
      }),
    ).toMatchObject({ version: 3 });
  });

  it("rejects a revision payload missing version", () => {
    expect(safeParseConfigRevision({ createdAt: "2026-12-01" }).success).toBe(
      false,
    );
  });
});

describe("known system config keys", () => {
  it("locks seeded keys from lib/system-config", () => {
    expect([...KNOWN_SYSTEM_CONFIG_KEYS]).toEqual([...CONTRACT_KNOWN_KEYS]);
  });
});

describe("listSystemConfigQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListSystemConfigQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listSystemConfigQuerySchema.parse({ page: "2", limit: "50" }),
    ).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented system config list filter %j",
    (filter) => {
      expect(safeParseListSystemConfigQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListSystemConfigQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListSystemConfigQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("upsert system config input", () => {
  it("requires key", () => {
    expect(
      safeParseUpsertSystemConfigInput({ key: "maintenance.mode" }).success,
    ).toBe(true);
    expect(safeParseUpsertSystemConfigInput({}).success).toBe(false);
  });
});

describe("system config list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseSystemConfigListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it("reads page and pageSize from the URL", () => {
    expect(
      parseSystemConfigListUrlQuery({ page: "3", pageSize: "50" }),
    ).toEqual({
      page: 3,
      pageSize: 50,
    });
  });
});

describe("system config permission codes", () => {
  it("locks /system-config to admin:system", () => { // pragma: allowlist secret
    expect(SYSTEM_CONFIG_ADMIN_PERMISSION).toBe("admin:system"); // pragma: allowlist secret
    expect(hasAdminSystem({ permissions: ["admin:system"] } as AuthUser)).toBe( // pragma: allowlist secret
      true,
    );
  });
});
