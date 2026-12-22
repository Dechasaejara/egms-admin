import { describe, expect, it } from "vitest";
import {
  INVENTORY_LIST_VIEWS,
  INVENTORY_PERMISSIONS,
  STAMP_LIST_STATUSES,
  STAMP_RETURN_LIST_STATUSES,
  inventoryListViewSchema,
  inventoryStampSchema,
  listInventoryQuerySchema,
  listInventoryReturnsQuerySchema,
  listInventoryStampsQuerySchema,
  parseListInventoryQuery,
  safeParseListInventoryQuery,
  safeParseListInventoryReturnsQuery,
  safeParseListInventoryStampsQuery,
  stampListStatusSchema,
  stampReturnListStatusSchema,
} from "@/features/inventory/schemas";
import {
  parseInventoryListUrlQuery,
  parseInventoryListView,
  parseInventoryReturnListStatus,
  parseInventoryStampListStatus,
} from "@/features/inventory/schemas";
import {
  canApproveStamps,
  canManageStamps,
  canOrderStamps,
  canReadStamps,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_STAMP_LIST_STATUSES = [
  "ISSUED",
  "ALLOCATED",
  "DELIVERED",
  "AFFIXED",
  "ACTIVATED",
  "IN_MARKET",
  "QUARANTINED",
  "RECALLED",
  "SEIZED",
  "DESTROYED",
  "REVOKED",
  "CANCELLED",
  "PULLED",
] as const;

const UNDOCUMENTED_STAMP_LIST_STATUSES = [
  "DRAFT",
  "RETURNED",
  "RETURN_REQUESTED",
  "PENDING",
  "ACTIVE",
] as const;

const CONTRACT_STAMP_RETURN_LIST_STATUSES = [
  "RETURN_REQUESTED",
  "RETURNED",
  "REJECTED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_STAMP_RETURN_LIST_STATUSES = [
  "ISSUED",
  "APPROVED",
  "PENDING",
  "DRAFT",
] as const;

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("inventory stamp list status schema", () => {
  it("locks GET stamps status values from lib/inventory-list", () => {
    expect([...STAMP_LIST_STATUSES]).toEqual([...CONTRACT_STAMP_LIST_STATUSES]);
    expect(stampListStatusSchema.options).toEqual([
      ...CONTRACT_STAMP_LIST_STATUSES,
    ]);
  });

  it.each(CONTRACT_STAMP_LIST_STATUSES)(
    "accepts documented stamp status %s",
    (status) => {
      expect(stampListStatusSchema.parse(status)).toBe(status);
      expect(parseInventoryStampListStatus(status)).toBe(status);
      expect(parseInventoryStampListStatus(status.toLowerCase())).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_STAMP_LIST_STATUSES)(
    "rejects undocumented stamp status %s",
    (status) => {
      expect(stampListStatusSchema.safeParse(status).success).toBe(false);
      expect(parseInventoryStampListStatus(status)).toBeUndefined();
    },
  );
});

describe("inventory return list status schema", () => {
  it("locks GET stamp-returns status values from lib/inventory-list", () => {
    expect([...STAMP_RETURN_LIST_STATUSES]).toEqual([
      ...CONTRACT_STAMP_RETURN_LIST_STATUSES,
    ]);
    expect(stampReturnListStatusSchema.options).toEqual([
      ...CONTRACT_STAMP_RETURN_LIST_STATUSES,
    ]);
  });

  it.each(UNDOCUMENTED_STAMP_RETURN_LIST_STATUSES)(
    "rejects undocumented return status %s",
    (status) => {
      expect(stampReturnListStatusSchema.safeParse(status).success).toBe(false);
      expect(parseInventoryReturnListStatus(status)).toBeUndefined();
    },
  );
});

describe("inventory list query schema", () => {
  it("defaults view to stamps and page/limit to 1/20", () => {
    expect(parseListInventoryQuery({})).toEqual({
      organizationId: undefined,
      batchId: undefined,
      view: "stamps",
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto the wire limit", () => {
    expect(
      parseListInventoryQuery({ page: "2", pageSize: "50", view: "returns" }),
    ).toMatchObject({ page: 2, limit: 50, pageSize: 50, view: "returns" });
  });

  it("rejects undocumented stamp status on the stamps view", () => {
    expect(
      safeParseListInventoryQuery({ view: "stamps", status: "RETURNED" }).success,
    ).toBe(false);
  });

  it("rejects undocumented return status on the returns view", () => {
    expect(
      safeParseListInventoryQuery({ view: "returns", status: "ISSUED" }).success,
    ).toBe(false);
  });

  it("rejects undocumented list views", () => {
    expect(inventoryListViewSchema.safeParse("orders").success).toBe(false);
    expect([...INVENTORY_LIST_VIEWS]).toEqual(["stamps", "returns"]);
    expect(parseInventoryListView("returns")).toBe("returns");
    expect(parseInventoryListView("orders")).toBe("stamps");
  });

  it("rejects a limit above 100", () => {
    expect(safeParseListInventoryStampsQuery({ limit: 101 }).success).toBe(false);
    expect(safeParseListInventoryReturnsQuery({ pageSize: 101 }).success).toBe(
      false,
    );
  });

  it("parses URL query through list-query helpers", () => {
    expect(
      parseInventoryListUrlQuery({
        organizationId: "org_1",
        view: "returns",
        status: "returned",
        page: "3",
        pageSize: "10",
      }),
    ).toMatchObject({
      organizationId: "org_1",
      view: "returns",
      status: "RETURNED",
      page: 3,
      pageSize: 10,
    });
  });

  it("accepts a documented stamp record", () => {
    expect(
      inventoryStampSchema.parse({
        id: "stm_1",
        uid: "UID-1",
        status: "ISSUED",
        organizationId: "org_1",
      }).id,
    ).toBe("stm_1");
  });
});

describe("inventory permission gates", () => {
  it("locks /auth/me codes used by the inventory slice", () => {
    expect(INVENTORY_PERMISSIONS).toEqual({
      read: "stamp:read",
      order: "stamp:order",
      manage: "stamp:manage",
      approve: "stamp:approve",
    });
  });

  it("reads stamps with stamp:read or stamp:order", () => {
    expect(canReadStamps(actor(["stamp:read"]))).toBe(true);
    expect(canReadStamps(actor(["stamp:order"]))).toBe(true);
    expect(canReadStamps(actor(["payment:read"]))).toBe(false);
    expect(canManageStamps(actor(["stamp:manage"]))).toBe(true);
    expect(canApproveStamps(actor(["stamp:approve"]))).toBe(true);
    expect(canOrderStamps(actor(["stamp:order"]))).toBe(true);
  });
});

describe("inventory stamps and returns query parsers", () => {
  it("accepts documented stamp and return filters", () => {
    expect(
      listInventoryStampsQuerySchema.parse({ status: "PULLED", limit: 20 }),
    ).toMatchObject({ status: "PULLED", limit: 20, page: 1 });
    expect(
      listInventoryReturnsQuerySchema.parse({ status: "RETURN_REQUESTED" }),
    ).toMatchObject({ status: "RETURN_REQUESTED" });
    expect(listInventoryQuerySchema.parse({ status: "ISSUED" }).status).toBe(
      "ISSUED",
    );
  });
});
