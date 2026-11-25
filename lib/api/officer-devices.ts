import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";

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

/** Live gateway — see lib/api/officer-devices + check:api */
export function listOfficerDevicesPage(
  token: string,
  filters: { officerId?: string; trustStatus?: string; page?: number; pageSize?: number } = {},
) {
  return apiPage<OfficerDevice>("/officer-devices", {
    token,
    query: filters,
  });
}

export function listAllOfficerDevices(
  token: string,
  filters: { officerId?: string; trustStatus?: string } = {},
) {
  return apiListAll<OfficerDevice>("/officer-devices", { token, query: filters });
}

export function getOfficerDevice(token: string, id: string) {
  return apiRequest<OfficerDeviceDetail>(`/officer-devices/${id}`, { token });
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
