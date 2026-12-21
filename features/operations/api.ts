import "server-only";

import { listFacilities } from "@/lib/api/facilities";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { getProductionLine } from "@/lib/api/production-lines";
import {
  getProductionLineOperations,
  listProductionLineOperations,
} from "@/lib/api/production-operations";
import type { Facility, Paginated, ProductionLineBoardRow } from "@/lib/api/types";
import {
  listOperationsQuerySchema,
  productionLineBoardRowSchema,
  type ListOperationsQuery,
} from "@/features/operations/schemas";

function logOperationsParseFailure(scope: string, error: unknown) {
  console.error(`Operations ${scope} failed schema parse`, error);
}

function keepBoardRow(
  scope: string,
  row: ProductionLineBoardRow,
): ProductionLineBoardRow {
  const parsed = productionLineBoardRowSchema.safeParse(row);
  if (!parsed.success) {
    logOperationsParseFailure(scope, parsed.error.flatten());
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

export async function listOperationsBoardForFeature(
  token: string,
  organizationId: string,
  filters: ListOperationsQuery | Record<string, unknown> = {},
): Promise<Paginated<ProductionLineBoardRow>> {
  const query = listOperationsQuerySchema.parse({
    ...filters,
    organizationId,
  });
  const rows = await listProductionLineOperations(token, organizationId);
  return paginateRows(
    rows.map((row) => keepBoardRow("list row", row)),
    query.page,
    query.pageSize,
  );
}

export async function getOperationsLineForFeature(
  token: string,
  productionLineId: string,
): Promise<ProductionLineBoardRow> {
  const row = await getProductionLineOperations(token, productionLineId);
  return keepBoardRow("detail", row);
}

export function listOperationsFacilitiesForFeature(
  token: string,
  organizationId: string,
): Promise<Facility[]> {
  return listFacilities(token, organizationId);
}

export {
  getProductionLine,
  getProductionLineOperations,
  listFacilities,
  listOrganizationsForScopePicker,
  listProductionLineOperations,
};
