import "server-only";

import {
  createOfficerDeviceEnrollmentToken,
  getOfficerDevice,
  listAllOfficerDevices,
  listOfficerDevicesPage,
  reassignOfficerDevice,
  registerOfficerDevice,
  resetOfficerDeviceEnrollment,
  type OfficerDeviceDetail,
} from "@/lib/api/officer-devices";
import { listAllFieldOfficers } from "@/lib/api/field-officers";
import type { AuthUser, Paginated } from "@/lib/api/types";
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

export {
  createOfficerDeviceEnrollmentToken,
  getOfficerDevice,
  listAllFieldOfficers,
  listAllOfficerDevices,
  listOfficerDevicesPage,
  reassignOfficerDevice,
  registerOfficerDevice,
  resetOfficerDeviceEnrollment,
};
