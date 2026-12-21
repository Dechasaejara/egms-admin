import "server-only";

import {
  getInspectionTemplate,
  listInspectionTemplates,
} from "@/lib/api/inspection-templates";
import type { InspectionTemplate, Paginated } from "@/lib/api/types";
import {
  inspectionTemplateSchema,
  listInspectionTemplatesQuerySchema,
  type ListInspectionTemplatesQuery,
} from "@/features/inspection-templates/schemas";

function logInspectionTemplateParseFailure(scope: string, error: unknown) {
  console.error(`Inspection template ${scope} failed schema parse`, error);
}

function keepTemplate(
  scope: string,
  row: InspectionTemplate,
): InspectionTemplate {
  const parsed = inspectionTemplateSchema.safeParse(row);
  if (!parsed.success) {
    logInspectionTemplateParseFailure(scope, parsed.error.flatten());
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

export async function listInspectionTemplatesForFeature(
  token: string,
  filters: ListInspectionTemplatesQuery | Record<string, unknown> = {},
): Promise<Paginated<InspectionTemplate>> {
  const query = listInspectionTemplatesQuerySchema.parse(filters);
  const rows = await listInspectionTemplates(token);
  return paginateRows(
    rows.map((row) => keepTemplate("list row", row)),
    query.page,
    query.pageSize,
  );
}

export async function getInspectionTemplateForFeature(
  token: string,
  id: string,
): Promise<InspectionTemplate> {
  return keepTemplate("detail", await getInspectionTemplate(token, id));
}

export { getInspectionTemplate, listInspectionTemplates };
