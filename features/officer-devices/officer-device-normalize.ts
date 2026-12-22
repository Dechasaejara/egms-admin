import type {
  OfficerDevice,
  OfficerDeviceDetail,
} from "@/features/officer-devices/api";
import { resolveOfficerDeviceEnrollmentContext } from "@/features/officer-devices/officer-device-enrollment-context";
import type { PageInfo, Paginated } from "@/lib/api/types";

type RawDevice = OfficerDeviceDetail & Record<string, unknown>;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function nestedOfficer(
  raw: RawDevice,
): OfficerDeviceDetail["officer"] | null | undefined {
  if (raw.officer && typeof raw.officer === "object") return raw.officer;
  const assignment =
    asRecord(raw.assignment) ??
    asRecord(raw.openAssignment) ??
    asRecord(raw.currentAssignment);
  const nested = assignment ? asRecord(assignment.officer) : null;
  if (!nested) return raw.officer;
  return {
    id: typeof nested.id === "string" ? nested.id : undefined,
    firstName: typeof nested.firstName === "string" ? nested.firstName : undefined,
    lastName: typeof nested.lastName === "string" ? nested.lastName : undefined,
    username: typeof nested.username === "string" ? nested.username : undefined,
    status: typeof nested.status === "string" ? nested.status : undefined,
  } as OfficerDeviceDetail["officer"];
}

/**
 * Flatten gateway list/detail shapes so UI can rely on top-level officerId,
 * trustStatus, and assignmentId (wave 4/25 — assignment often nested).
 */
export function normalizeOfficerDevice(
  raw: OfficerDevice | OfficerDeviceDetail,
  routeDeviceId?: string,
): OfficerDeviceDetail {
  const row = raw as RawDevice;
  const enrollment = resolveOfficerDeviceEnrollmentContext(
    row,
    row.id || routeDeviceId || "",
  );
  const officer = nestedOfficer(row);
  const deviceCode =
    (typeof row.deviceCode === "string" && row.deviceCode) ||
    (typeof row.code === "string" ? row.code : undefined) ||
    undefined;
  const displayName =
    (typeof row.displayName === "string" && row.displayName) ||
    (typeof row.name === "string" ? row.name : undefined) ||
    undefined;

  return {
    ...row,
    id: enrollment.deviceId,
    deviceCode,
    displayName,
    officerId: enrollment.officerId ?? row.officerId,
    trustStatus: enrollment.trustStatus || row.trustStatus,
    assignmentId: enrollment.assignmentId ?? row.assignmentId,
    officer: officer ?? row.officer,
    assignment:
      row.assignment ??
      (enrollment.assignmentId
        ? {
            id: enrollment.assignmentId,
            officerId: enrollment.officerId,
          }
        : row.assignment),
  };
}

export function normalizeOfficerDevicePage(
  page: Paginated<OfficerDevice | OfficerDeviceDetail>,
): Paginated<OfficerDeviceDetail> {
  return {
    data: page.data.map((row) => normalizeOfficerDevice(row)),
    pageInfo: page.pageInfo,
  };
}

export function paginateOfficerDevicesLocally(
  rows: OfficerDeviceDetail[],
  page: number,
  pageSize: number,
): Paginated<OfficerDeviceDetail> {
  const safePage = Math.max(1, page);
  const safeSize = Math.max(1, pageSize);
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize) || 1);
  const start = (safePage - 1) * safeSize;
  const data = rows.slice(start, start + safeSize);
  const pageInfo: PageInfo = {
    currentPage: safePage,
    pageSize: safeSize,
    totalPages,
    totalItems,
    hasNextPage: start + safeSize < totalItems,
    hasPreviousPage: safePage > 1,
  };
  return { data, pageInfo };
}
