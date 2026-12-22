import "server-only";
import {
  ApiError,
  apiListAll,
  apiPage,
  apiRequest,
} from "@/lib/api/client";
import { normalizeOfficerDevice, normalizeOfficerDevicePage, paginateOfficerDevicesLocally } from "@/features/officer-devices/officer-device-normalize";
import { listAllFieldOfficers } from "@/features/field-officers/api";
import {
  listOfficerDevicesQuerySchema,
  officerDeviceDetailSchema,
  officerDeviceSchema,
  registerOfficerDeviceInputSchema,
  resetOfficerDeviceEnrollmentInputSchema,
  type ListOfficerDevicesQuery,
  type RegisterOfficerDeviceInputValue,
  type ResetOfficerDeviceEnrollmentInputValue,
} from "@/features/officer-devices/schemas";
import type { AuthUser, Paginated } from "@/lib/api/types";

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

function logOfficerDeviceParseFailure(scope: string, error: unknown) {
  console.error(`Officer device ${scope} failed schema parse`, error);
}

function keepOfficerDevice(
  scope: string,
  row: OfficerDeviceDetail,
): OfficerDeviceDetail {
  const parsed = officerDeviceDetailSchema.safeParse(row);
  if (!parsed.success) {
    const listParsed = officerDeviceSchema.safeParse(row);
    if (!listParsed.success) {
      logOfficerDeviceParseFailure(scope, parsed.error.flatten());
    }
  }
  return row;
}

/**
 * Gateway list: GET `/officer-devices` with `page` + `limit`.
 * `pageSize` is the UI alias; the SSoT client sends `limit` on the wire.
 */
export async function listOfficerDevicesForFeature(
  token: string,
  filters: ListOfficerDevicesQuery | Record<string, unknown> = {},
): Promise<Paginated<OfficerDeviceDetail>> {
  const query = listOfficerDevicesQuerySchema.parse(filters);
  const page = await listOfficerDevicesPage(token, {
    officerId: query.officerId,
    trustStatus: query.trustStatus,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepOfficerDevice("list row", row)),
  };
}

export async function getOfficerDeviceForFeature(
  token: string,
  id: string,
): Promise<OfficerDeviceDetail> {
  const row = await getOfficerDevice(token, id);
  return keepOfficerDevice("detail", row);
}

export function listOfficerDeviceFieldOfficersForFeature(
  token: string,
  filters: { status?: string } = {},
): Promise<AuthUser[]> {
  return listAllFieldOfficers(token, filters);
}

export function registerOfficerDeviceForFeature(
  token: string,
  input: RegisterOfficerDeviceInputValue,
) {
  return registerOfficerDevice(
    token,
    registerOfficerDeviceInputSchema.parse(input),
  );
}

export function resetOfficerDeviceEnrollmentForFeature(
  token: string,
  id: string,
  input: ResetOfficerDeviceEnrollmentInputValue,
) {
  return resetOfficerDeviceEnrollment(
    token,
    id,
    resetOfficerDeviceEnrollmentInputSchema.parse(input),
  );
}

export { listAllFieldOfficers };
