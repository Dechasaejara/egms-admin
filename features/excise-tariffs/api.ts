import "server-only";
import { ApiError, apiListAll, apiRequest } from "@/lib/api/client";
import {
  createExciseTariffInputSchema,
  exciseTariffSchema,
  listExciseTariffsQuerySchema,
  updateExciseTariffInputSchema,
  type CreateExciseTariffInputValue,
  type ListExciseTariffsQuery,
  type UpdateExciseTariffInputValue,
} from "@/features/excise-tariffs/schemas";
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

function logExciseTariffParseFailure(scope: string, error: unknown) {
  console.error(`Excise tariff ${scope} failed schema parse`, error);
}

function keepExciseTariff(scope: string, tariff: ExciseTariff): ExciseTariff {
  const parsed = exciseTariffSchema.safeParse(tariff);
  if (!parsed.success) {
    logExciseTariffParseFailure(scope, parsed.error.flatten());
  }
  return tariff;
}

export async function listExciseTariffsForFeature(
  token: string,
  filters: ListExciseTariffsQuery | Record<string, unknown> = {},
): Promise<ExciseTariff[]> {
  const query = listExciseTariffsQuerySchema.parse(filters);
  const rows = await listExciseTariffs(token, {
    includeInactive: query.includeInactive,
  });
  return rows.map((row) => keepExciseTariff("list row", row));
}

export async function getExciseTariffForFeature(
  token: string,
  id: string,
): Promise<ExciseTariff> {
  const tariff = await findExciseTariff(token, id);
  return keepExciseTariff("detail", tariff);
}

export function createExciseTariffForFeature(
  token: string,
  input: CreateExciseTariffInputValue,
) {
  return createExciseTariff(token, createExciseTariffInputSchema.parse(input));
}

export function updateExciseTariffForFeature(
  token: string,
  id: string,
  input: UpdateExciseTariffInputValue,
) {
  return updateExciseTariff(
    token,
    id,
    updateExciseTariffInputSchema.parse(input),
  );
}

