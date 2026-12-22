import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import {
  createDistributionPartnerInputSchema,
  distributionPartnerSchema,
  listDistributionPartnersQuerySchema,
  type CreateDistributionPartnerInputValue,
  type ListDistributionPartnersQuery,
} from "@/features/distribution/schemas";
import type { DistributionPartner, Paginated } from "@/lib/api/types";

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

function logDistributionParseFailure(scope: string, error: unknown) {
  console.error(`Distribution ${scope} failed schema parse`, error);
}

function keepPartner(
  scope: string,
  partner: DistributionPartner,
): DistributionPartner {
  const parsed = distributionPartnerSchema.safeParse(partner);
  if (!parsed.success) {
    logDistributionParseFailure(scope, parsed.error.flatten());
  }
  return partner;
}

function paginateRows<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize) || 1);
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    pageInfo: {
      currentPage,
      pageSize,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

/**
 * Gateway list: GET `/organizations/{organizationId}/distribution-partners`
 * with `page` + `limit`. `pageSize` is the UI alias; the wire query uses `limit`.
 * `status` is forwarded as a query param and never re-filtered locally.
 * Unpaged array payloads (no server pagination) are sliced locally.
 */
export async function listDistributionPartnersForFeature(
  token: string,
  organizationId: string,
  filters: ListDistributionPartnersQuery | Record<string, unknown> = {},
): Promise<Paginated<DistributionPartner>> {
  const query = listDistributionPartnersQuerySchema.parse(filters);
  const page = await apiPage<DistributionPartner>(
    `/organizations/${organizationId}/distribution-partners`,
    {
      token,
      query: {
        status: query.status,
        page: query.page,
        limit: query.limit,
      },
    },
  );
  const sliced =
    page.pageInfo.totalItems === page.data.length &&
    page.data.length > query.limit
      ? paginateRows(page.data, query.page, query.limit)
      : page;
  return {
    ...sliced,
    data: sliced.data.map((row) => keepPartner("partner list row", row)),
  };
}

export async function getDistributionPartnerForFeature(
  token: string,
  organizationId: string,
  id: string,
): Promise<DistributionPartner> {
  const partner = await getDistributionPartner(token, organizationId, id);
  return keepPartner("partner detail", partner);
}

export function createDistributionPartnerForFeature(
  token: string,
  input: CreateDistributionPartnerInputValue,
) {
  const parsed = createDistributionPartnerInputSchema.parse(input);
  return createDistributionPartner(token, parsed.organizationId, {
    code: parsed.code,
    nameEn: parsed.nameEn,
    nameAm: parsed.nameAm,
    type: parsed.type,
    regionId: parsed.regionId,
    latitude: parsed.latitude,
    longitude: parsed.longitude,
    distributionRadiusKm: parsed.distributionRadiusKm,
  });
}

