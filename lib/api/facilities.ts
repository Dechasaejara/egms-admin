import "server-only";
import { cache } from "react";
import { apiList, apiPage, apiRequest } from "@/lib/api/client";
import type { Facility, FacilityType, Paginated } from "@/lib/api/types";

export type CreateFacilityInput = {
  organizationId: string;
  nameEn: string;
  nameAm: string;
  type: FacilityType;
  regionId: string;
  zoneId: string;
  woredaId: string;
  kebeleId: string;
  addressLine1?: string;
  latitude?: number;
  longitude?: number;
};

export type UpdateFacilityInput = {
  nameEn?: string;
  nameAm?: string;
  addressLine1?: string;
  latitude?: number;
  longitude?: number;
};

const NO_FACILITY_FILTERS: { status?: string; type?: string } = {};

export function listFacilities(
  token: string,
  organizationId: string,
  filters: { status?: string; type?: string } = NO_FACILITY_FILTERS,
) {
  return listFacilitiesCached(
    token,
    organizationId,
    filters.status ?? "",
    filters.type ?? "",
  );
}

const listFacilitiesCached = cache(
  async (token: string, organizationId: string, status: string, type: string) =>
    apiList<Facility>(`/facilities/organization/${organizationId}`, {
      token,
      query: { status: status || undefined, type: type || undefined },
    }),
);

/**
 * Gateway list: GET `/facilities/organization/{organizationId}` with `page` + `limit`.
 * `pageSize` is the UI alias; the wire query uses `limit`.
 */
export function listFacilitiesPage(
  token: string,
  organizationId: string,
  filters: {
    status?: string;
    type?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<Facility>> {
  return apiPage<Facility>(`/facilities/organization/${organizationId}`, {
    token,
    query: {
      status: filters.status,
      type: filters.type,
      page: filters.page ?? 1,
      limit: filters.pageSize ?? 20,
    },
  });
}

export const getFacility = cache(async function getFacility(
  token: string,
  id: string,
) {
  return apiRequest<Facility>(`/facilities/${id}`, { token });
});

export function createFacility(token: string, input: CreateFacilityInput) {
  return apiRequest<Facility>("/facilities", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateFacility(
  token: string,
  id: string,
  input: UpdateFacilityInput,
) {
  return apiRequest<Facility>(`/facilities/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function approveFacility(token: string, id: string) {
  return apiRequest<Facility>(`/facilities/${id}/approve`, {
    method: "POST",
    token,
  });
}

export function suspendFacility(token: string, id: string, reason?: string) {
  return apiRequest<Facility>(`/facilities/${id}/suspend`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}

export function closeFacility(token: string, id: string, reason?: string) {
  return apiRequest<Facility>(`/facilities/${id}/close`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}
