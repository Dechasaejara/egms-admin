import "server-only";

import {
  createExciseTariff,
  findExciseTariff,
  listExciseTariffs,
  updateExciseTariff,
} from "@/lib/api/excise-tariffs";
import type { ExciseTariff } from "@/lib/api/types";
import {
  createExciseTariffInputSchema,
  exciseTariffSchema,
  listExciseTariffsQuerySchema,
  updateExciseTariffInputSchema,
  type CreateExciseTariffInputValue,
  type ListExciseTariffsQuery,
  type UpdateExciseTariffInputValue,
} from "@/features/excise-tariffs/schemas";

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

export {
  createExciseTariff,
  findExciseTariff,
  listExciseTariffs,
  updateExciseTariff,
} from "@/lib/api/excise-tariffs";
