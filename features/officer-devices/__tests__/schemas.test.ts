import { describe, expect, it } from "vitest";
import {
  OFFICER_DEVICE_PERMISSIONS,
  OFFICER_DEVICE_RESET_REASON_MAX,
  OFFICER_DEVICE_RESET_REASON_MIN,
  OFFICER_DEVICE_TRUST_STATUSES,
  listOfficerDevicesQuerySchema,
  officerDeviceDetailSchema,
  officerDeviceSchema,
  officerDeviceTrustStatusSchema,
  parseListOfficerDevicesQuery,
  registerOfficerDeviceInputSchema,
  resetOfficerDeviceEnrollmentInputSchema,
  safeParseListOfficerDevicesQuery,
  safeParseRegisterOfficerDeviceInput,
  safeParseResetOfficerDeviceEnrollmentInput,
} from "@/features/officer-devices/schemas";
import {
  parseOfficerDeviceTrustStatus,
  parseOfficerDevicesListUrlQuery,
} from "@/features/officer-devices/schemas";
import {
  canIssueOfficerEnrollmentToken,
  canReadOfficerDevices,
  canReassignOfficerDevice,
  canRegisterOfficerDevice,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";

const CONTRACT_OFFICER_DEVICE_TRUST_STATUSES = [
  "UNKNOWN",
  "TRUSTED",
  "REVOKED",
] as const;

const UNDOCUMENTED_OFFICER_DEVICE_TRUST_STATUSES = [
  "PENDING",
  "ACTIVE",
  "SUSPENDED",
  "ENROLLED",
  "UNTRUSTED",
] as const;

const documentedDevice = {
  id: "odev_1",
  deviceCode: "ENF-1",
  displayName: "Reader one",
  manufacturerSerial: "SN-1",
  trustStatus: "UNKNOWN",
  officerId: "off_1",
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

describe("officer device trust status schema", () => {
  it("locks GET /officer-devices trustStatus values", () => {
    expect([...OFFICER_DEVICE_TRUST_STATUSES]).toEqual([
      ...CONTRACT_OFFICER_DEVICE_TRUST_STATUSES,
    ]);
    expect(officerDeviceTrustStatusSchema.options).toEqual([
      ...CONTRACT_OFFICER_DEVICE_TRUST_STATUSES,
    ]);
  });

  it.each(CONTRACT_OFFICER_DEVICE_TRUST_STATUSES)(
    "accepts documented trust status %s",
    (status) => {
      expect(officerDeviceTrustStatusSchema.parse(status)).toBe(status);
      expect(parseOfficerDeviceTrustStatus(status)).toBe(status);
      expect(parseOfficerDeviceTrustStatus(status.toLowerCase())).toBe(status);
    },
  );

  it.each(UNDOCUMENTED_OFFICER_DEVICE_TRUST_STATUSES)(
    "rejects undocumented trust status %s",
    (status) => {
      expect(officerDeviceTrustStatusSchema.safeParse(status).success).toBe(
        false,
      );
      expect(parseOfficerDeviceTrustStatus(status)).toBeUndefined();
    },
  );
});

describe("officerDeviceSchema", () => {
  it("parses a documented GET /officer-devices row", () => {
    expect(officerDeviceSchema.parse(documentedDevice)).toMatchObject(
      documentedDevice,
    );
  });

  it("rejects a device payload missing id", () => {
    expect(
      officerDeviceSchema.safeParse({ deviceCode: "ENF-1" }).success,
    ).toBe(false);
  });

  it("parses a documented GET /officer-devices/{id} payload", () => {
    expect(
      officerDeviceDetailSchema.parse({
        ...documentedDevice,
        assignmentId: "asg_1",
        certificate: {
          id: "cert_1",
          fingerprintSha256: "abc",
          publicKeyPem: "-----BEGIN PUBLIC KEY-----",
          validUntil: "2027-01-01T00:00:00.000Z",
        },
      }),
    ).toMatchObject({ id: "odev_1", assignmentId: "asg_1" });
  });
});

describe("registerOfficerDeviceInputSchema", () => {
  const validInput = {
    deviceCode: "ENF-1",
    displayName: "Reader one",
    officerId: "off_1",
    manufacturerSerial: "SN-1",
  };

  it("accepts documented POST /officer-devices fields", () => {
    expect(registerOfficerDeviceInputSchema.parse(validInput)).toMatchObject(
      validInput,
    );
  });

  it.each(["deviceCode", "displayName", "officerId"] as const)(
    "rejects register input missing %s",
    (field) => {
      const input = { ...validInput };
      delete input[field];
      expect(registerOfficerDeviceInputSchema.safeParse(input).success).toBe(
        false,
      );
      expect(safeParseRegisterOfficerDeviceInput(input).success).toBe(false);
    },
  );
});

describe("resetOfficerDeviceEnrollmentInputSchema", () => {
  it("locks enrollment-reset reason length 10-300", () => {
    expect(OFFICER_DEVICE_RESET_REASON_MIN).toBe(10);
    expect(OFFICER_DEVICE_RESET_REASON_MAX).toBe(300);
    expect(
      resetOfficerDeviceEnrollmentInputSchema.parse({
        reason: "Lost device reported by officer",
      }),
    ).toMatchObject({ reason: "Lost device reported by officer" });
  });

  it("rejects a short or oversized reset reason", () => {
    expect(
      safeParseResetOfficerDeviceEnrollmentInput({ reason: "too short" })
        .success,
    ).toBe(false);
    expect(
      safeParseResetOfficerDeviceEnrollmentInput({
        reason: "x".repeat(301),
      }).success,
    ).toBe(false);
  });
});

describe("listOfficerDevicesQuerySchema sends page + limit", () => {
  it("defaults page and limit", () => {
    expect(parseListOfficerDevicesQuery({})).toEqual({
      officerId: undefined,
      trustStatus: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("maps pageSize onto limit for GET /officer-devices", () => {
    expect(
      listOfficerDevicesQuerySchema.parse({
        officerId: "off_1",
        trustStatus: "trusted",
        page: "2",
        pageSize: "50",
      }),
    ).toEqual({
      officerId: "off_1",
      trustStatus: "TRUSTED",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_OFFICER_DEVICE_TRUST_STATUSES)(
    "rejects undocumented list trustStatus %s",
    (trustStatus) => {
      expect(safeParseListOfficerDevicesQuery({ trustStatus }).success).toBe(
        false,
      );
    },
  );

  it("rejects limit above 100", () => {
    expect(safeParseListOfficerDevicesQuery({ limit: 101 }).success).toBe(false);
  });
});

describe("officer devices list URL query", () => {
  it("defaults page/limit to 1/20 and drops undocumented trustStatus", () => {
    expect(parseOfficerDevicesListUrlQuery({})).toEqual({
      officerId: undefined,
      trustStatus: undefined,
      page: 1,
      pageSize: 20,
    });
    expect(
      parseOfficerDevicesListUrlQuery({ trustStatus: "PENDING" }).trustStatus,
    ).toBeUndefined();
  });
});

describe("officer device permission codes", () => {
  it("locks /auth/me codes used by the officer-devices console", () => {
    expect(OFFICER_DEVICE_PERMISSIONS).toEqual({
      read: "officer-device:read",
      register: "officer-device:register",
      enroll: "officer-device:enroll",
      manage: "officer-device:manage",
    });
    expect(canReadOfficerDevices(actor(["officer-device:read"]))).toBe(true);
    expect(canReadOfficerDevices(actor(["factory-device:read"]))).toBe(false);
    expect(canRegisterOfficerDevice(actor(["officer-device:register"]))).toBe(
      true,
    );
    expect(
      canIssueOfficerEnrollmentToken(actor(["officer-device:enroll"])),
    ).toBe(true);
    expect(canReassignOfficerDevice(actor(["officer-device:manage"]))).toBe(
      true,
    );
  });
});
