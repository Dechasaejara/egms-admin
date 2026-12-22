import { describe, expect, it } from "vitest";
import {
  edgeDeviceHref,
  edgeGatewayHref,
  edgeListHref,
  parseEdgeListUrlQuery,
} from "@/features/edge/schemas";
import {
  EDGE_DEVICE_TYPES,
  EDGE_LIST_TABS,
  EDGE_MANAGE_PERMISSION,
  EDGE_READ_PERMISSION,
  EDGE_REGISTER_PERMISSION,
  edgeDeviceSchema,
  edgeDeviceTypeSchema,
  edgeGatewaySchema,
  edgeListTabSchema,
  listEdgeDevicesQuerySchema,
  listEdgeGatewaysQuerySchema,
  parseListEdgeDevicesQuery,
  parseListEdgeFleetQuery,
  parseListEdgeGatewaysQuery,
  provisionEdgeGatewayInputSchema,
  registerEdgeDeviceInputSchema,
  safeParseListEdgeDevicesQuery,
  safeParseListEdgeFleetQuery,
  safeParseListEdgeGatewaysQuery,
  safeParseProvisionEdgeGatewayInput,
  safeParseRegisterEdgeDeviceInput,
} from "@/features/edge/schemas";

const CONTRACT_EDGE_DEVICE_TYPES = [
  "SCANNER",
  "CAMERA",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "SENSOR",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

const UNDOCUMENTED_EDGE_DEVICE_TYPES = [
  "PRINTER",
  "LINE",
  "HANDHELD",
  "GATEWAY",
  "READER",
  "TABLET",
] as const;

const UNDOCUMENTED_LIST_FILTERS = [
  { status: "ACTIVE" },
  { type: "SCANNER" },
  { facilityId: "fac_1" },
  { q: "gw" },
] as const;

describe("edge device type schema", () => {
  it("locks live POST /admin/edge-devices type values from the register form", () => { // pragma: allowlist secret
    expect(edgeDeviceTypeSchema.options).toEqual([...CONTRACT_EDGE_DEVICE_TYPES]);
    expect(EDGE_DEVICE_TYPES).toEqual([...CONTRACT_EDGE_DEVICE_TYPES]);
  });

  it.each(CONTRACT_EDGE_DEVICE_TYPES)("accepts documented type %s", (type) => {
    expect(edgeDeviceTypeSchema.parse(type)).toBe(type);
  });

  it.each(UNDOCUMENTED_EDGE_DEVICE_TYPES)(
    "rejects undocumented type %s",
    (type) => {
      expect(edgeDeviceTypeSchema.safeParse(type).success).toBe(false);
    },
  );
});

describe("edge list tab schema", () => {
  it("locks /edge tabs to gateways and devices", () => {
    expect(edgeListTabSchema.options).toEqual([...EDGE_LIST_TABS]);
  });

  it("rejects undocumented tab values", () => {
    expect(edgeListTabSchema.safeParse("printers").success).toBe(false);
    expect(safeParseListEdgeFleetQuery({ tab: "monitor" }).success).toBe(false);
  });
});

describe("edge record schemas", () => {
  it("parses a live gateway payload", () => {
    expect(
      edgeGatewaySchema.parse({
        id: "gw_1",
        organizationId: "org_1",
        facilityId: "fac_1",
        gatewayCode: "GW-1",
        hardwareSerial: "SN-1",
        status: "ACTIVE",
      }),
    ).toMatchObject({ id: "gw_1", gatewayCode: "GW-1" });
  });

  it("rejects a gateway payload missing id", () => {
    expect(edgeGatewaySchema.safeParse({ gatewayCode: "GW-1" }).success).toBe(
      false,
    );
  });

  it("parses a live device payload", () => {
    expect(
      edgeDeviceSchema.parse({
        id: "dev_1",
        deviceCode: "ED-1",
        type: "SCANNER",
        status: "ACTIVE",
      }),
    ).toMatchObject({ id: "dev_1", type: "SCANNER" });
  });

  it("rejects a device payload missing id", () => {
    expect(edgeDeviceSchema.safeParse({ deviceCode: "ED-1" }).success).toBe(
      false,
    );
  });
});

describe("edge mutation input schemas", () => {
  const provision = {
    organizationId: "org_1",
    facilityId: "fac_1",
    gatewayCode: "GW-1",
    hardwareSerial: "SN-1",
  };

  it("accepts documented POST /admin/edge-gateways fields", () => { // pragma: allowlist secret
    expect(provisionEdgeGatewayInputSchema.parse(provision)).toEqual(provision);
  });

  it.each(["organizationId", "facilityId", "gatewayCode", "hardwareSerial"] as const)(
    "rejects provision input missing %s",
    (field) => {
      const input = { ...provision };
      delete input[field];
      expect(safeParseProvisionEdgeGatewayInput(input).success).toBe(false);
    },
  );

  const register = {
    organizationId: "org_1",
    facilityId: "fac_1",
    deviceCode: "ED-1",
    type: "CAMERA" as const,
  };

  it("accepts documented POST /admin/edge-devices fields", () => { // pragma: allowlist secret
    expect(registerEdgeDeviceInputSchema.parse(register)).toEqual(register);
    expect(
      registerEdgeDeviceInputSchema.parse({
        ...register,
        edgeGatewayId: "gw_1",
        productionLineId: "line_1",
      }),
    ).toMatchObject({ edgeGatewayId: "gw_1", productionLineId: "line_1" });
  });

  it.each(CONTRACT_EDGE_DEVICE_TYPES)(
    "accepts register type %s",
    (type) => {
      expect(
        registerEdgeDeviceInputSchema.parse({ ...register, type }),
      ).toMatchObject({ type });
    },
  );

  it.each(UNDOCUMENTED_EDGE_DEVICE_TYPES)(
    "rejects undocumented register type %s",
    (type) => {
      expect(
        safeParseRegisterEdgeDeviceInput({ ...register, type }).success,
      ).toBe(false);
    },
  );
});

describe("listEdgeGatewaysQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListEdgeGatewaysQuery({ organizationId: "org_1" })).toEqual({
      organizationId: "org_1",
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(
      listEdgeGatewaysQuerySchema.parse({
        organizationId: "org_1",
        page: "2",
        limit: "50",
      }),
    ).toMatchObject({
      organizationId: "org_1",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects a gateway list without organizationId", () => {
    expect(safeParseListEdgeGatewaysQuery({ page: 1 }).success).toBe(false);
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented gateway list filter %j",
    (filter) => {
      expect(
        safeParseListEdgeGatewaysQuery({
          organizationId: "org_1",
          ...filter,
        }).success,
      ).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(
      safeParseListEdgeGatewaysQuery({ organizationId: "org_1", page: 0 })
        .success,
    ).toBe(false);
    expect(
      safeParseListEdgeGatewaysQuery({ organizationId: "org_1", limit: 101 })
        .success,
    ).toBe(false);
  });
});

describe("listEdgeDevicesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListEdgeDevicesQuery({ organizationId: "org_1" })).toMatchObject({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it.each(UNDOCUMENTED_LIST_FILTERS)(
    "rejects undocumented device list filter %j",
    (filter) => {
      expect(
        safeParseListEdgeDevicesQuery({
          organizationId: "org_1",
          ...filter,
        }).success,
      ).toBe(false);
    },
  );

  it("forwards page and pageSize", () => {
    expect(
      listEdgeDevicesQuerySchema.parse({
        organizationId: "org_1",
        page: 3,
        pageSize: 10,
      }),
    ).toMatchObject({ page: 3, limit: 10, pageSize: 10 });
  });
});

describe("edge list URL parsers", () => {
  it("defaults tab to gateways and pageSize to 20", () => {
    expect(parseEdgeListUrlQuery({})).toMatchObject({
      tab: "gateways",
      page: 1,
      pageSize: 20,
    });
    expect(parseListEdgeFleetQuery({})).toMatchObject({
      tab: "gateways",
      page: 1,
      limit: 20,
    });
  });

  it("drops undocumented URL tabs instead of sending them", () => {
    expect(parseEdgeListUrlQuery({ tab: "printers" }).tab).toBe("gateways");
  });

  it("keeps organizationId, tab, and pagination on list hrefs", () => {
    expect(
      edgeListHref({ organizationId: "org_1", tab: "devices", page: 2 }),
    ).toBe("/edge?organizationId=org_1&tab=devices&page=2");
    expect(edgeGatewayHref("gw_1", "org_1")).toBe(
      "/edge/gateways/gw_1?organizationId=org_1",
    );
    expect(edgeDeviceHref("dev_1", "org_1")).toBe(
      "/edge/devices/dev_1?organizationId=org_1",
    );
  });
});

describe("edge permission codes", () => {
  it("locks /auth/me factory-device permission codes used by /edge", () => {
    expect(EDGE_READ_PERMISSION).toBe("factory-device:read");
    expect(EDGE_REGISTER_PERMISSION).toBe("factory-device:register");
    expect(EDGE_MANAGE_PERMISSION).toBe("factory-device:manage");
  });
});
