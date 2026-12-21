import "server-only";

import { cache } from "react";
import { apiList, apiPage, apiRequest } from "@/lib/api/client";
import type { Paginated, ProductionLine } from "@/lib/api/types";

export type CreateProductionLineInput = {
  lineCode: string;
  name: string;
  description?: string;
};

export type UpdateProductionLineInput = {
  name?: string;
  description?: string;
};

export function listProductionLines(
  token: string,
  facilityId: string,
  filters: { status?: string } = {},
) {
  return listProductionLinesCached(token, facilityId, filters.status ?? "");
}

const listProductionLinesCached = cache(
  async (token: string, facilityId: string, status: string) =>
    apiList<ProductionLine>(`/facilities/${facilityId}/production-lines`, {
      token,
      query: { status: status || undefined },
    }),
);

export function listProductionLinesPage(
  token: string,
  facilityId: string,
  filters: { status?: string; page?: number; pageSize?: number } = {},
): Promise<Paginated<ProductionLine>> {
  return apiPage<ProductionLine>(`/facilities/${facilityId}/production-lines`, {
    token,
    query: {
      status: filters.status,
      page: filters.page ?? 1,
      limit: filters.pageSize ?? 20,
    },
  });
}

export const getProductionLine = cache(async function getProductionLine(
  token: string,
  id: string,
) {
  return apiRequest<ProductionLine>(`/production-lines/${id}`, { token });
});

export function createProductionLine(
  token: string,
  facilityId: string,
  input: CreateProductionLineInput,
) {
  return apiRequest<ProductionLine>(`/facilities/${facilityId}/production-lines`, {
    method: "POST",
    token,
    body: input,
  });
}

export function updateProductionLine(
  token: string,
  id: string,
  input: UpdateProductionLineInput,
) {
  return apiRequest<ProductionLine>(`/production-lines/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function commissionProductionLine(token: string, id: string) {
  return apiRequest<ProductionLine>(`/production-lines/${id}/commission`, {
    method: "POST",
    token,
  });
}

export function suspendProductionLine(token: string, id: string, reason?: string) {
  return apiRequest<ProductionLine>(`/production-lines/${id}/suspend`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}

export function reactivateProductionLine(token: string, id: string) {
  return apiRequest<ProductionLine>(`/production-lines/${id}/reactivate`, {
    method: "POST",
    token,
  });
}

export function decommissionProductionLine(token: string, id: string, reason?: string) {
  return apiRequest<ProductionLine>(`/production-lines/${id}/decommission`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}
