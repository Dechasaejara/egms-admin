import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { DistributionPartner } from "@/lib/api/types";

export function listDistributionPartners(token: string, organizationId: string) {
  return apiListAll<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners`,
    { token },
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
  status: string,
) {
  return apiRequest<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners/${id}/status`,
    { method: "PATCH", token, body: { status } },
  );
}
