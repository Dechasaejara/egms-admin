import { describe, expect, it } from "vitest";
import {
  SHIPMENTS_PERMISSIONS,
  TRACE_ENTITY_TYPES,
  createTraceEntityInputSchema,
  listShipmentsQuerySchema,
  packTraceEntityInputSchema,
  parseListShipmentsQuery,
  safeParseCreateTraceEntityInput,
  safeParseListShipmentsQuery,
  shipmentSchema,
  traceEntitySchema,
  traceEntityTypeSchema,
} from "@/features/shipments/schemas";
import { parseShipmentsListUrlQuery } from "@/features/shipments/schemas";
import {
  canCreateTrace,
  canReadTrace,
  canUpdateTrace,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_ENTITY_TYPES = ["PACKAGE", "CASE", "CARTON", "PALLET"] as const;
const UNDOCUMENTED_ENTITY_TYPES = [
  "BOX",
  "CONTAINER",
  "UNIT",
  "SHIPMENT",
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

describe("trace entity type schema", () => {
  it("locks pack types sent by the live create form", () => {
    expect([...TRACE_ENTITY_TYPES]).toEqual([...CONTRACT_ENTITY_TYPES]);
    expect(traceEntityTypeSchema.options).toEqual([...CONTRACT_ENTITY_TYPES]);
  });

  it.each(CONTRACT_ENTITY_TYPES)("accepts documented entity type %s", (type) => {
    expect(traceEntityTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_ENTITY_TYPES)(
    "rejects undocumented entity type %s",
    (type) => {
      expect(traceEntityTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("shipments list query schema", () => {
  it("defaults page/limit to 1/20", () => {
    expect(parseListShipmentsQuery({})).toEqual({
      organizationId: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto the wire limit", () => {
    expect(listShipmentsQuerySchema.parse({ page: 3, pageSize: 50 })).toMatchObject(
      { page: 3, limit: 50, pageSize: 50 },
    );
  });

  it("rejects a limit above 100", () => {
    expect(safeParseListShipmentsQuery({ limit: 101 }).success).toBe(false);
  });

  it("parses URL query through list-query helpers", () => {
    expect(
      parseShipmentsListUrlQuery({
        organizationId: "org_1",
        page: "2",
        pageSize: "10",
      }),
    ).toEqual({ organizationId: "org_1", page: 2, pageSize: 10 });
  });
});

describe("shipments mutation schemas", () => {
  it("accepts documented create-entity fields", () => {
    expect(
      createTraceEntityInputSchema.parse({
        organizationId: "org_1",
        entityType: "CASE",
        externalIdentifier: "CASE-1",
      }).entityType,
    ).toBe("CASE");
  });

  it("rejects undocumented create-entity types", () => {
    expect(
      safeParseCreateTraceEntityInput({
        organizationId: "org_1",
        entityType: "BOX",
        externalIdentifier: "CASE-1",
      }).success,
    ).toBe(false);
  });

  it("requires stampIds or childEntityIds to pack", () => {
    expect(
      packTraceEntityInputSchema.safeParse({
        organizationId: "org_1",
        entityId: "ent_1",
      }).success,
    ).toBe(false);
    expect(
      packTraceEntityInputSchema.parse({
        organizationId: "org_1",
        entityId: "ent_1",
        stampIds: ["stm_1"],
      }).stampIds,
    ).toEqual(["stm_1"]);
  });

  it("accepts documented entity and shipment records", () => {
    expect(traceEntitySchema.parse({ id: "ent_1", entityType: "PALLET" }).id).toBe(
      "ent_1",
    );
    expect(shipmentSchema.parse({ id: "shp_1", reference: "LOAD-1" }).id).toBe(
      "shp_1",
    );
  });
});

describe("shipments permission gates", () => {
  it("locks /auth/me codes used by the shipments slice", () => {
    expect(SHIPMENTS_PERMISSIONS).toEqual({
      read: "trace:read",
      create: "trace:create",
      update: "trace:update",
    });
  });

  it("reads with trace:read or trace:create", () => {
    expect(canReadTrace(actor(["trace:read"]))).toBe(true);
    expect(canReadTrace(actor(["trace:create"]))).toBe(true);
    expect(canReadTrace(actor(["distribution:read"]))).toBe(false);
    expect(canCreateTrace(actor(["trace:create"]))).toBe(true);
    expect(canUpdateTrace(actor(["trace:update"]))).toBe(true);
    expect(canUpdateTrace(actor(["trace:create"]))).toBe(true);
  });
});
