import "server-only";

import { listExternalSystems } from "@/lib/api/admin";
import type { ExternalSystem, Paginated } from "@/lib/api/types";
import {
  listProvidersQuerySchema,
  providerSchema,
  type ListProvidersQuery,
} from "@/features/providers/schemas";

function logProviderParseFailure(scope: string, error: unknown) {
  console.error(`Provider ${scope} failed schema parse`, error);
}

function keepProvider(scope: string, row: ExternalSystem): ExternalSystem {
  const parsed = providerSchema.safeParse(row);
  if (!parsed.success) {
    logProviderParseFailure(scope, parsed.error.flatten());
  }
  return row;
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

export async function listProvidersForFeature(
  token: string,
  filters: ListProvidersQuery | Record<string, unknown> = {},
): Promise<Paginated<ExternalSystem>> {
  const query = listProvidersQuerySchema.parse(filters);
  const rows = await listExternalSystems(token);
  return paginateRows(
    rows.map((row) => keepProvider("list row", row)),
    query.page,
    query.pageSize,
  );
}

export { listExternalSystems };
