import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { DistributionPartner } from "@/lib/api/types";

export type DistributionPartnerStatus = "ACTIVE" | "SUSPENDED" | "ARCHIVED";

export function getDistributionPartner(token: string, organizationId: string, id: string) {
  return apiRequest<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners/${id}`,
    { token },
  );
}

export function updateDistributionPartner(
  token: string,
  organizationId: string,
  id: string,
  input: {
    nameEn?: string;
    nameAm?: string;
    regionId?: string;
    addressLine1?: string;
    latitude?: number;
    longitude?: number;
    distributionRadiusKm?: number;
  },
) {
  return apiRequest<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners/${id}`,
    { method: "PATCH", token, body: input },
  );
}

export function listDistributionPartners(
  token: string,
  organizationId: string,
  filters: { status?: string } = {},
) {
  return apiListAll<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners`,
    { token, query: filters },
  );
}

export function createDistributionPartner(
  token: string,
  organizationId: string,
  input: {
    code: string;
    nameEn: string;
    nameAm: string;
    type: string;
    regionId?: string;
    latitude?: number;
    longitude?: number;
    distributionRadiusKm?: number;
  },
) {
  return apiRequest<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners`,
    { method: "POST", token, body: input },
  );
}

export function setDistributionPartnerStatus(
  token: string,
  organizationId: string,
  id: string,
  status: DistributionPartnerStatus,
) {
  return apiRequest<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners/${id}/status`,
    { method: "PATCH", token, body: { status } },
  );
}
