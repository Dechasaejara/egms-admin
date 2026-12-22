import { describe, expect, it } from "vitest";
import {
  normalizeOfficerDevice,
  paginateOfficerDevicesLocally,
} from "@/features/officer-devices/officer-device-normalize";

describe("normalizeOfficerDevice", () => {
  it("flattens officerId and assignmentId from openAssignment", () => {
    const normalized = normalizeOfficerDevice({
      id: "dev-1",
      deviceCode: "ENF-1",
      trustStatus: "unknown",
      openAssignment: {
        id: "asg-1",
        officerId: "off-1",
        status: "PENDING",
      },
    });
    expect(normalized.officerId).toBe("off-1");
    expect(normalized.assignmentId).toBe("asg-1");
    expect(normalized.trustStatus).toBe("UNKNOWN");
  });

  it("uses nested officer profile when present", () => {
    const normalized = normalizeOfficerDevice({
      id: "dev-2",
      code: "ENF-2",
      name: "Reader two",
      assignment: {
        id: "asg-2",
        officerId: "off-2",
        status: "ACTIVE",
      },
      officer: {
        id: "off-2",
        firstName: "Abebe",
        lastName: "Kebede",
        username: "officer.abebe",
        status: "ACTIVE",
      },
    } as never);
    expect(normalized.deviceCode).toBe("ENF-2");
    expect(normalized.displayName).toBe("Reader two");
    expect(normalized.officerId).toBe("off-2");
    expect(normalized.officer?.firstName).toBe("Abebe");
  });
});

describe("paginateOfficerDevicesLocally", () => {
  it("slices rows for server grid fallback", () => {
    const rows = Array.from({ length: 25 }, (_, i) =>
      normalizeOfficerDevice({
        id: `d-${i}`,
        deviceCode: `ENF-${i}`,
        trustStatus: "TRUSTED",
        officerId: "off",
      }),
    );
    const page = paginateOfficerDevicesLocally(rows, 2, 10);
    expect(page.data).toHaveLength(10);
    expect(page.data[0]?.id).toBe("d-10");
    expect(page.pageInfo.totalItems).toBe(25);
    expect(page.pageInfo.hasPreviousPage).toBe(true);
    expect(page.pageInfo.hasNextPage).toBe(true);
  });
});
