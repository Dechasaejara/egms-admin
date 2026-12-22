import { describe, expect, it } from "vitest";
import {
  parseBroadcastStatus,
  parseBroadcastsListUrlQuery,
} from "@/features/broadcasts/schemas";
import {
  BROADCAST_AUDIENCES,
  BROADCAST_MANAGE_PERMISSION,
  BROADCAST_MODES,
  BROADCAST_STATUSES,
  broadcastSchema,
  listBroadcastsQuerySchema,
  parseListBroadcastsQuery,
  safeParseBroadcast,
  safeParseCreateBroadcastInput,
  safeParseListBroadcastsQuery,
} from "@/features/broadcasts/schemas";
import { canManageBroadcasts } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_BROADCAST_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "ENDED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_BROADCAST_STATUSES = [
  "PUBLISHED",
  "EXPIRED",
  "ARCHIVED",
  "PENDING",
] as const;

const UNDOCUMENTED_LIST_FILTERS = [
  { mode: "NOTICE" },
  { audience: "PUBLIC" },
  { q: "banner" },
  { organizationId: "org_1" },
] as const;

const documentedBroadcast = {
  id: "bc_1",
  title: "Maintenance tonight",
  message: "Portal is read-only.",
  mode: "MAINTENANCE",
  audience: "ALL_USERS",
  status: "DRAFT",
  startsAt: "2026-12-21T18:00:00.000Z",
};

describe("broadcast schema", () => {
  it("parses a live GET /broadcasts row", () => {
    expect(broadcastSchema.parse(documentedBroadcast)).toMatchObject({
      id: "bc_1",
      status: "DRAFT",
    });
  });

  it("rejects a broadcast payload missing id", () => {
    expect(
      safeParseBroadcast({
        title: "Notice",
        message: "Hello",
        mode: "NOTICE",
        audience: "PUBLIC",
        startsAt: "2026-12-21T18:00:00.000Z",
      }).success,
    ).toBe(false);
  });
});

describe("broadcast documented enums", () => {
  it("locks live mode, audience, and status values", () => {
    expect([...BROADCAST_MODES]).toEqual([
      "NOTICE",
      "DEGRADED",
      "READ_ONLY",
      "MAINTENANCE",
    ]);
    expect([...BROADCAST_AUDIENCES]).toEqual([
      "PUBLIC",
      "TAXPAYER_ORGS",
      "TAX_AUTHORITY",
      "ALL_USERS",
    ]);
    expect([...BROADCAST_STATUSES]).toEqual([...CONTRACT_BROADCAST_STATUSES]);
  });

  it.each(UNDOCUMENTED_BROADCAST_STATUSES)(
    "rejects undocumented broadcast status %s",
    (status) => {
      expect(parseBroadcastStatus(status)).toBeUndefined();
      expect(safeParseListBroadcastsQuery({ status }).success).toBe(false);
    },
  );
});

describe("listBroadcastsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListBroadcastsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts status, page, and limit", () => {
    expect(
      listBroadcastsQuerySchema.parse({
        status: "active",
        page: "2",
        limit: "50",
      }),
    ).toEqual({
      status: "ACTIVE",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented broadcast list filter %j",
    (filter) => {
      expect(safeParseListBroadcastsQuery(filter).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListBroadcastsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListBroadcastsQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("create broadcast input", () => {
  it("requires title, message, mode, audience, and startsAt", () => {
    expect(
      safeParseCreateBroadcastInput({
        title: "Notice",
        message: "Hello",
        mode: "NOTICE",
        audience: "PUBLIC",
        startsAt: "2026-12-21T18:00:00.000Z",
      }).success,
    ).toBe(true);
    expect(safeParseCreateBroadcastInput({ title: "Notice" }).success).toBe(
      false,
    );
  });
});

describe("broadcasts list URL parser", () => {
  it("defaults page and pageSize", () => {
    expect(parseBroadcastsListUrlQuery({})).toEqual({
      page: 1,
      pageSize: 20,
    });
  });

  it("reads documented status and pagination", () => {
    expect(
      parseBroadcastsListUrlQuery({
        status: "DRAFT",
        page: "3",
        pageSize: "50",
      }),
    ).toEqual({
      status: "DRAFT",
      page: 3,
      pageSize: 50,
    });
  });
});

describe("broadcast permission codes", () => {
  it("locks /broadcasts to broadcast:manage", () => {
    expect(BROADCAST_MANAGE_PERMISSION).toBe("broadcast:manage");
    expect(
      canManageBroadcasts({ permissions: ["broadcast:manage"] } as AuthUser),
    ).toBe(true);
    expect(
      canManageBroadcasts({ permissions: ["admin:system"] } as AuthUser), // pragma: allowlist secret
    ).toBe(false);
  });
});
