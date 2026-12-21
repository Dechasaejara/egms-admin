import "server-only";

import { apiPage } from "@/lib/api/client";
import {
  createDistributionPartner,
  getDistributionPartner,
  setDistributionPartnerStatus,
  updateDistributionPartner,
} from "@/lib/api/distribution";
import type { DistributionPartner, Paginated } from "@/lib/api/types";
import {
  createDistributionPartnerInputSchema,
  distributionPartnerSchema,
  listDistributionPartnersQuerySchema,
  type CreateDistributionPartnerInputValue,
  type ListDistributionPartnersQuery,
} from "@/features/distribution/schemas";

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
 * Unpaged array payloads are sliced locally after the gateway response.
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
  const rows = query.status
    ? page.data.filter(
        (row) => (row.status ?? "").toUpperCase() === query.status,
      )
    : page.data;
  const sliced =
    page.pageInfo.totalItems === page.data.length &&
    page.data.length > query.limit
      ? paginateRows(rows, query.page, query.limit)
      : { ...page, data: rows };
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

export {
  createDistributionPartner,
  getDistributionPartner,
  setDistributionPartnerStatus,
  updateDistributionPartner,
};
