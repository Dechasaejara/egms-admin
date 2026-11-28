import "server-only";
import { ApiError, apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import {
  normalizeOfficerDevice,
  normalizeOfficerDevicePage,
  paginateOfficerDevicesLocally,
} from "@/lib/officer-device-normalize";

export type OfficerDevice = {
  id: string;
  deviceCode?: string;
  displayName?: string;
  manufacturerSerial?: string;
  trustStatus?: "UNKNOWN" | "TRUSTED" | "REVOKED" | string;
  officerId?: string;
  created?: boolean;
  replacesDeviceId?: string | null;
  revokedDeviceId?: string | null;
};

export type OfficerDeviceDetail = OfficerDevice & {
  assignment?: { id?: string; status?: string; officerId?: string } | null;
  openAssignment?: { id?: string; status?: string; officerId?: string } | null;
  currentAssignment?: { id?: string; status?: string; officerId?: string } | null;
  assignmentId?: string;
  assignments?: Array<{ id?: string; status?: string; officerId?: string }>;
  certificate?: {
    id?: string;
    publicKeyPem?: string;
    fingerprintSha256?: string;
    validUntil?: string;
  } | null;
  officer?: Pick<AuthUser, "id" | "firstName" | "lastName" | "username" | "status"> | null;
};

export type OfficerDeviceRegisterInput = {
  deviceCode: string;
  displayName: string;
  officerId: string;
  manufacturerSerial?: string;
};

export type OfficerDeviceEnrollmentToken = {
  enrollmentToken: string;
  deviceId: string;
  assignmentId: string;
  officerId: string;
  expiresAt: string;
};

export type OfficerDeviceEnrollmentResetInput = {
  reason: string;
  expiresInMinutes?: number;
};

export type OfficerDeviceEnrollmentReset = OfficerDeviceEnrollmentToken & {
  revokedCertificateId?: string;
  revokedFingerprintSha256?: string;
};

/**
 * Live gateway GET /officer-devices.
 * Pagination: `page` + `limit` only (Nest rejects `pageSize` → 400).
 * On 400, fall back to filtered list + local page slice so the grid still renders.
 */
export async function listOfficerDevicesPage(
  token: string,
  filters: { officerId?: string; trustStatus?: string; page?: number; pageSize?: number } = {},
) {
  const { page = 1, pageSize = 10, officerId, trustStatus } = filters;
  const filterQuery = { officerId, trustStatus };
  try {
    const result = await apiPage<OfficerDevice>("/officer-devices", {
      token,
      query: {
        ...filterQuery,
        page,
        limit: pageSize,
      },
    });
    return normalizeOfficerDevicePage(result);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 400) throw error;
    const rows = (await apiListAll<OfficerDevice>("/officer-devices", {
      token,
      query: filterQuery,
    })).map((row) => normalizeOfficerDevice(row));
    return paginateOfficerDevicesLocally(rows, page, pageSize);
  }
}

export async function listAllOfficerDevices(
  token: string,
  filters: { officerId?: string; trustStatus?: string } = {},
) {
  const rows = await apiListAll<OfficerDevice>("/officer-devices", {
    token,
    query: filters,
  });
  return rows.map((row) => normalizeOfficerDevice(row));
}

export async function getOfficerDevice(token: string, id: string) {
  const row = await apiRequest<OfficerDeviceDetail>(`/officer-devices/${id}`, { token });
  return normalizeOfficerDevice(row, id);
}

export function registerOfficerDevice(token: string, input: OfficerDeviceRegisterInput) {
  return apiRequest<OfficerDevice>("/officer-devices", {
    method: "POST",
    token,
    body: input,
  });
}

export function createOfficerDeviceEnrollmentToken(
  token: string,
  id: string,
  input: { expiresInMinutes?: number } = {},
) {
  return apiRequest<OfficerDeviceEnrollmentToken>(`/officer-devices/${id}/enrollment-tokens`, {
    method: "POST",
    token,
    body: input,
  });
}

export function reassignOfficerDevice(token: string, id: string, officerId: string) {
  return apiRequest<OfficerDevice>(`/officer-devices/${id}/reassign`, {
    method: "POST",
    token,
    body: { officerId },
  });
}

export function resetOfficerDeviceEnrollment(
  token: string,
  id: string,
  input: OfficerDeviceEnrollmentResetInput,
) {
  return apiRequest<OfficerDeviceEnrollmentReset>(`/officer-devices/${id}/enrollment-reset`, {
    method: "POST",
    token,
    body: input,
  });
}
