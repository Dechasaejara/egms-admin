import { describe, expect, it } from "vitest";
import {
  DEVICE_MONITOR_LIST_PRESENCES,
  DEVICE_MONITOR_LIST_TYPES,
  DEVICE_MONITOR_PERMISSIONS,
  DEVICE_MONITOR_RUN_PRESENCES,
  DEVICE_STORED_LIFECYCLE_STATUSES,
  PRINTER_CLASSES,
  PRINTER_RUN_COMMANDS,
  deviceMonitorListPresenceSchema,
  deviceMonitorListTypeSchema,
  deviceMonitorRowSchema,
  deviceStoredLifecycleStatusSchema,
  listDeviceMonitorQuerySchema,
  parseListDeviceMonitorQuery,
  printerClassSchema,
  printerRunCommandSchema,
  registerPrinterInputSchema,
  safeParseListDeviceMonitorQuery,
  safeParseReclassifyPrinterInput,
  safeParseRegisterPrinterInput,
} from "@/features/devices/schemas";
import {
  parseDeviceMonitorListPresence,
  parseDeviceMonitorListType,
  parseDevicesListUrlQuery,
} from "@/features/devices/schemas";
import {
  canManageFactoryDevice,
  canOperateProductionLine,
  canReadDeviceMonitor,
  canReadFactoryDevice,
  canRegisterFactoryDevice,
  hasAdminSystem, // pragma: allowlist secret
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_DEVICE_MONITOR_LIST_TYPES = [
  "PRINTER",
  "CAMERA",
  "SCANNER",
  "SENSOR",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

const UNDOCUMENTED_DEVICE_MONITOR_LIST_TYPES = [
  "LINE",
  "HANDHELD",
  "GATEWAY",
  "READER",
  "EDGE",
] as const;

const CONTRACT_DEVICE_MONITOR_LIST_PRESENCES = ["ONLINE", "OFFLINE"] as const;
const UNDOCUMENTED_DEVICE_MONITOR_LIST_PRESENCES = [
  "DEGRADED",
  "UNKNOWN",
  "AWAY",
] as const;

const CONTRACT_PRINTER_CLASSES = ["LINE", "HANDHELD"] as const;
const UNDOCUMENTED_PRINTER_CLASSES = ["DESKTOP", "MOBILE", "PRINTER"] as const;

const CONTRACT_STORED_LIFECYCLE = [
  "SUSPENDED",
  "REVOKED",
  "DECOMMISSIONED",
  "PROVISIONING",
] as const;

const documentedRow = {
  id: "dev_1",
  deviceCode: "PRN-001",
  type: "PRINTER",
  printerClass: "LINE",
  printConfirmationRequired: true,
  status: "PROVISIONING",
  presence: "ONLINE",
  lastSeenAt: "2026-01-01T00:00:00.000Z",
  organization: {
    id: "org_1",
    organizationCode: "ORG",
    legalNameEn: "Acme",
    legalNameAm: "አክሜ",
  },
  facility: { id: "fac_1", nameEn: "Plant", nameAm: "ፋብሪካ" },
};

function actor(permissions: string[]): AuthUser {
  return {
    id: "user_1",
    email: "ops@example.test",
    username: "ops",
    userType: "PLATFORM_ADMIN", // pragma: allowlist secret
    permissions,
  } as AuthUser;
}

describe("device monitor list type schema", () => {
  it("locks GET /devices/monitor type values from lib/device-monitor-list", () => {
    expect([...DEVICE_MONITOR_LIST_TYPES]).toEqual([
      ...CONTRACT_DEVICE_MONITOR_LIST_TYPES,
    ]);
    expect(deviceMonitorListTypeSchema.options).toEqual([
      ...CONTRACT_DEVICE_MONITOR_LIST_TYPES,
    ]);
  });

  it.each(CONTRACT_DEVICE_MONITOR_LIST_TYPES)(
    "accepts documented monitor type %s",
    (type) => {
      expect(deviceMonitorListTypeSchema.parse(type)).toBe(type);
      expect(parseDeviceMonitorListType(type)).toBe(type);
      expect(parseDeviceMonitorListType(type.toLowerCase())).toBe(type);
    },
  );

  it.each(UNDOCUMENTED_DEVICE_MONITOR_LIST_TYPES)(
    "rejects undocumented monitor type %s",
    (type) => {
      expect(deviceMonitorListTypeSchema.safeParse(type).success).toBe(false);
      expect(parseDeviceMonitorListType(type)).toBeUndefined();
    },
  );
});

describe("device monitor list presence schema", () => {
  it("locks GET /devices/monitor presence values", () => {
    expect([...DEVICE_MONITOR_LIST_PRESENCES]).toEqual([
      ...CONTRACT_DEVICE_MONITOR_LIST_PRESENCES,
    ]);
    expect(deviceMonitorListPresenceSchema.options).toEqual([
      ...CONTRACT_DEVICE_MONITOR_LIST_PRESENCES,
    ]);
  });

  it.each(CONTRACT_DEVICE_MONITOR_LIST_PRESENCES)(
    "accepts documented presence %s",
    (presence) => {
      expect(deviceMonitorListPresenceSchema.parse(presence)).toBe(presence);
      expect(parseDeviceMonitorListPresence(presence)).toBe(presence);
    },
  );

  it.each(UNDOCUMENTED_DEVICE_MONITOR_LIST_PRESENCES)(
    "rejects undocumented list presence %s",
    (presence) => {
      expect(deviceMonitorListPresenceSchema.safeParse(presence).success).toBe(
        false,
      );
      expect(parseDeviceMonitorListPresence(presence)).toBeUndefined();
    },
  );
});

describe("printer class, run command, and lifecycle schemas", () => {
  it("locks printer classes used by register and reclassify", () => {
    expect([...PRINTER_CLASSES]).toEqual([...CONTRACT_PRINTER_CLASSES]);
    expect(printerClassSchema.options).toEqual([...CONTRACT_PRINTER_CLASSES]);
  });

  it.each(UNDOCUMENTED_PRINTER_CLASSES)(
    "rejects undocumented printer class %s",
    (printerClass) => {
      expect(printerClassSchema.safeParse(printerClass).success).toBe(false);
    },
  );

  it("locks printer run commands START and STOP", () => {
    expect([...PRINTER_RUN_COMMANDS]).toEqual(["START", "STOP"]);
    expect(printerRunCommandSchema.parse("START")).toBe("START");
    expect(printerRunCommandSchema.safeParse("PAUSE").success).toBe(false);
  });

  it("locks stored lifecycle statuses distinct from presence", () => {
    expect([...DEVICE_STORED_LIFECYCLE_STATUSES]).toEqual([
      ...CONTRACT_STORED_LIFECYCLE,
    ]);
    expect(deviceStoredLifecycleStatusSchema.parse("SUSPENDED")).toBe("SUSPENDED");
    expect(deviceStoredLifecycleStatusSchema.safeParse("OFFLINE").success).toBe(
      false,
    );
  });

  it("locks printer-run presence ONLINE and DEGRADED", () => {
    expect([...DEVICE_MONITOR_RUN_PRESENCES]).toEqual(["ONLINE", "DEGRADED"]);
  });
});

describe("deviceMonitorRowSchema", () => {
  it("parses a documented GET /devices/{id}/monitor payload", () => {
    expect(deviceMonitorRowSchema.parse(documentedRow)).toMatchObject(
      documentedRow,
    );
  });

  it("rejects a monitor payload missing id", () => {
    expect(deviceMonitorRowSchema.safeParse({ deviceCode: "PRN-001" }).success).toBe(
      false,
    );
  });
});

describe("register and reclassify inputs", () => {
  const validRegister = {
    facilityId: "fac_1",
    deviceCode: "PRN-001",
    printerClass: "LINE" as const,
  };

  it("accepts documented POST /admin/devices fields", () => { // pragma: allowlist secret
    expect(registerPrinterInputSchema.parse(validRegister)).toMatchObject(
      validRegister,
    );
  });

  it.each(["facilityId", "deviceCode", "printerClass"] as const)(
    "rejects register input missing %s",
    (field) => {
      const input = { ...validRegister };
      delete input[field];
      expect(safeParseRegisterPrinterInput(input).success).toBe(false);
    },
  );

  it("rejects undocumented register printerClass", () => {
    expect(
      safeParseRegisterPrinterInput({
        ...validRegister,
        printerClass: "DESKTOP",
      }).success,
    ).toBe(false);
  });

  it("rejects undocumented reclassify printerClass", () => {
    expect(
      safeParseReclassifyPrinterInput({
        deviceId: "dev_1",
        printerClass: "MOBILE",
      }).success,
    ).toBe(false);
  });
});

describe("listDeviceMonitorQuerySchema sends page + limit", () => {
  it("defaults page and limit", () => {
    expect(parseListDeviceMonitorQuery({})).toEqual({
      organizationId: undefined,
      facilityId: undefined,
      type: undefined,
      presence: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto limit for GET /devices/monitor", () => {
    expect(
      listDeviceMonitorQuerySchema.parse({
        organizationId: "org_1",
        facilityId: "fac_1",
        type: "printer",
        presence: "online",
        page: "2",
        pageSize: "50",
      }),
    ).toEqual({
      organizationId: "org_1",
      facilityId: "fac_1",
      type: "PRINTER",
      presence: "ONLINE",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_DEVICE_MONITOR_LIST_TYPES)(
    "rejects undocumented list type %s",
    (type) => {
      expect(safeParseListDeviceMonitorQuery({ type }).success).toBe(false);
    },
  );

  it.each(UNDOCUMENTED_DEVICE_MONITOR_LIST_PRESENCES)(
    "rejects undocumented list presence %s",
    (presence) => {
      expect(safeParseListDeviceMonitorQuery({ presence }).success).toBe(false);
    },
  );

  it("rejects limit above 100", () => {
    expect(safeParseListDeviceMonitorQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("devices list URL query", () => {
  it("defaults page/limit to 1/20 and drops undocumented filters", () => {
    expect(parseDevicesListUrlQuery({})).toEqual({
      organizationId: undefined,
      facilityId: undefined,
      type: undefined,
      presence: undefined,
      page: 1,
      pageSize: 20,
      tab: undefined,
    });
    expect(parseDevicesListUrlQuery({ type: "GATEWAY" }).type).toBeUndefined();
    expect(
      parseDevicesListUrlQuery({ presence: "DEGRADED" }).presence,
    ).toBeUndefined();
  });
});

describe("device monitor permission codes", () => {
  it("locks /auth/me codes used by the devices console", () => {
    expect(DEVICE_MONITOR_PERMISSIONS).toEqual({
      read: "factory-device:read",
      manage: "factory-device:manage",
      register: "factory-device:register",
      printConfirmation: "admin:system", // pragma: allowlist secret
      printerRun: "production-line:operate",
    });
    expect(canReadFactoryDevice(actor(["factory-device:read"]))).toBe(true);
    expect(canReadDeviceMonitor(actor(["factory-device:read"]))).toBe(true);
    expect(canReadDeviceMonitor(actor(["officer-device:read"]))).toBe(false);
    expect(canManageFactoryDevice(actor(["factory-device:manage"]))).toBe(true);
    expect(canRegisterFactoryDevice(actor(["factory-device:register"]))).toBe(
      true,
    );
    expect(hasAdminSystem(actor(["admin:system"]))).toBe(true); // pragma: allowlist secret
    expect(canOperateProductionLine(actor(["production-line:operate"]))).toBe(
      true,
    );
  });
});
