import "server-only";
import { ApiError, apiListAll, apiRequest } from "@/lib/api/client";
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

/** OpenAPI has no `GET /ADM/excise-tariffs/{id}`; resolve the row from the list. */
export async function findExciseTariff(token: string, id: string) {
  const rows = await listExciseTariffs(token, { includeInactive: true });
  const tariff = rows.find((row) => row.id === id);
  if (!tariff) {
    throw new ApiError(404, "NOT_FOUND", "Excise tariff not found");
  }
  return tariff;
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
