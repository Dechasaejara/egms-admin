import { describe, expect, it } from "vitest";
import { parseFeatureFlagsListUrlQuery } from "@/features/feature-flags/schemas";
import {
  FEATURE_FLAG_ADMIN_PERMISSION, // pragma: allowlist secret
  FEATURE_FLAG_STATUSES,
  featureFlagSchema,
  listFeatureFlagsQuerySchema,
  parseListFeatureFlagsQuery,
  safeParseFeatureFlag,
  safeParseListFeatureFlagsQuery,
  safeParseUpsertFeatureFlagInput,
} from "@/features/feature-flags/schemas";
import { hasAdminSystem } from "@/lib/auth/permissions"; // pragma: allowlist secret
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_FEATURE_FLAG_STATUSES = ["ENABLED", "DISABLED", "ROLLOUT"] as const;

const UNDOCUMENTED_FEATURE_FLAG_STATUSES = [
  "ACTIVE",
  "ON",
  "OFF",
  "PENDING",
] as const;

const UNDOCUMENTED_LIST_FILTERS = [
  { status: "ENABLED" },
  { key: "erp.integration" },
  { environment: "default" },
  { q: "stamp" },
] as const;

describe("feature flag schema", () => {
  it("parses a live GET /admin/feature-flags row", () => { // pragma: allowlist secret
    expect(
      featureFlagSchema.parse({
        id: "ff_1",
        key: "erp.integration",
        status: "DISABLED",
        rolloutPercent: 0,
        environment: "default",
      }),
    ).toMatchObject({ key: "erp.integration", status: "DISABLED" });
  });

  it("rejects a flag payload missing key", () => {
    expect(safeParseFeatureFlag({ status: "ENABLED" }).success).toBe(false);
  });
});

describe("feature flag documented enums", () => {
  it("locks FEATURE_FLAG_STATUSES", () => {
    expect([...FEATURE_FLAG_STATUSES]).toEqual([
      ...CONTRACT_FEATURE_FLAG_STATUSES,
    ]);
  });

  it.each(UNDOCUMENTED_FEATURE_FLAG_STATUSES)(
    "rejects undocumented feature flag status %s on upsert",
    (status) => {
      expect(
        safeParseUpsertFeatureFlagInput({
          key: "erp.integration",
          status,
        }).success,
      ).toBe(false);
    },
  );
});

describe("listFeatureFlagsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListFeatureFlagsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listFeatureFlagsQuerySchema.parse({ page: "2", limit: "50" }),
    ).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented feature flag list filter %j",
    (filter) => {
      expect(safeParseListFeatureFlagsQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListFeatureFlagsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListFeatureFlagsQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("feature flags list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseFeatureFlagsListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it("reads page and pageSize from the URL", () => {
    expect(
      parseFeatureFlagsListUrlQuery({ page: "3", pageSize: "50" }),
    ).toEqual({
      page: 3,
      pageSize: 50,
    });
  });
});

describe("feature flag permission codes", () => {
  it("locks /feature-flags to admin:system", () => { // pragma: allowlist secret
    expect(FEATURE_FLAG_ADMIN_PERMISSION).toBe("admin:system"); // pragma: allowlist secret
    expect(hasAdminSystem({ permissions: ["admin:system"] } as AuthUser)).toBe( // pragma: allowlist secret
      true,
    );
    expect(
      hasAdminSystem({ permissions: ["broadcast:manage"] } as AuthUser), // pragma: allowlist secret
    ).toBe(false);
  });
});
