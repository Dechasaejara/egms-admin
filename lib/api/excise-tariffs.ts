import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { ExciseTariff } from "@/lib/api/types";

export function listExciseTariffs(
  token: string,
  filters: { includeInactive?: boolean } = {},
) {
  return apiListAll<ExciseTariff>("/admin/excise-tariffs", {
    token,
    query: {
      includeInactive: filters.includeInactive ? "true" : undefined,
    },
  });
}

export function getExciseTariff(token: string, id: string) {
  return apiRequest<ExciseTariff>(`/admin/excise-tariffs/${id}`, { token });
}

export function createExciseTariff(
  token: string,
  input: {
    goodsCategoryId: string;
    rate: number;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    status?: string;
  },
) {
  return apiRequest<ExciseTariff>("/admin/excise-tariffs", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateExciseTariff(
  token: string,
  id: string,
  input: {
    rate?: number;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    status?: string;
  },
) {
  return apiRequest<ExciseTariff>(`/admin/excise-tariffs/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}
