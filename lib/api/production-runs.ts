import "server-only";

import { cache } from "react";
import { apiList, apiPage, apiRequest } from "@/lib/api/client";
import type {
  Paginated,
  ProductionRun,
  ProductionRunReconciliation,
} from "@/lib/api/types";

export type CreateProductionRunInput = {
  productId: string;
  plannedQuantity: number;
};

export type UpdateProductionRunInput = {
  plannedQuantity?: number;
};

export function listProductionRuns(
  token: string,
  productionLineId: string,
  filters: { status?: string } = {},
) {
  return listProductionRunsCached(token, productionLineId, filters.status ?? "");
}

const listProductionRunsCached = cache(
  async (token: string, productionLineId: string, status: string) =>
    apiList<ProductionRun>(`/production-lines/${productionLineId}/production-runs`, {
      token,
      query: { status: status || undefined },
    }),
);

export function listProductionRunsPage(
  token: string,
  productionLineId: string,
  filters: { status?: string; page?: number; pageSize?: number } = {},
): Promise<Paginated<ProductionRun>> {
  return apiPage<ProductionRun>(
    `/production-lines/${productionLineId}/production-runs`,
    {
      token,
      query: {
        status: filters.status,
        page: filters.page ?? 1,
        limit: filters.pageSize ?? 20,
      },
    },
  );
}

export const getProductionRun = cache(async function getProductionRun(
  token: string,
  id: string,
) {
  return apiRequest<ProductionRun>(`/production-runs/${id}`, { token });
});

export function getProductionRunReconciliation(token: string, id: string) {
  return apiRequest<ProductionRunReconciliation>(`/production-runs/${id}/reconciliation`, {
    token,
  });
}

export function createProductionRun(
  token: string,
  productionLineId: string,
  input: CreateProductionRunInput,
) {
  return apiRequest<ProductionRun>(
    `/production-lines/${productionLineId}/production-runs`,
    {
      method: "POST",
      token,
      body: input,
    },
  );
}

export function updateProductionRun(
  token: string,
  id: string,
  input: UpdateProductionRunInput,
) {
  return apiRequest<ProductionRun>(`/production-runs/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function startProductionRun(token: string, id: string) {
  return apiRequest<ProductionRun>(`/production-runs/${id}/start`, {
    method: "POST",
    token,
  });
}

export function pauseProductionRun(token: string, id: string, reason?: string) {
  return apiRequest<ProductionRun>(`/production-runs/${id}/pause`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}

export function resumeProductionRun(token: string, id: string) {
  return apiRequest<ProductionRun>(`/production-runs/${id}/resume`, {
    method: "POST",
    token,
  });
}

export function completeProductionRun(
  token: string,
  id: string,
  input: { actualQuantity: number },
) {
  return apiRequest<ProductionRun>(`/production-runs/${id}/complete`, {
    method: "POST",
    token,
    body: input,
  });
}

export function cancelProductionRun(token: string, id: string, reason?: string) {
  return apiRequest<ProductionRun>(`/production-runs/${id}/cancel`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
  });
}
