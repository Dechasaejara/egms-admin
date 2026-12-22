import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import { inspectionTemplateSchema, listInspectionTemplatesQuerySchema, type ListInspectionTemplatesQuery } from "@/features/inspection-templates/schemas";
import type { InspectionTemplate, InspectionType, Paginated } from "@/lib/api/types";

export type InspectionTemplateItemInput = {
  code: string;
  labelEn: string;
  labelAm: string;
  required: boolean;
};

export type InspectionTemplateStatusInput =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "ARCHIVED"
  | "DELETED";

export function listInspectionTemplates(token: string) {
  return apiListAll<InspectionTemplate>("/admin/inspection-templates", { token });
}

export function getInspectionTemplate(token: string, id: string) {
  return apiRequest<InspectionTemplate>(`/admin/inspection-templates/${id}`, { token });
}

export function createInspectionTemplate(
  token: string,
  input: {
    code: string;
    nameEn: string;
    nameAm: string;
    inspectionType: InspectionType;
    checklist: InspectionTemplateItemInput[];
    isDefault?: boolean;
  },
) {
  return apiRequest<InspectionTemplate>("/admin/inspection-templates", {
    method: "POST",
    token,
    body: input,
  });
}

export function updateInspectionTemplate(
  token: string,
  id: string,
  input: {
    nameEn?: string;
    nameAm?: string;
    isDefault?: boolean;
    status?: InspectionTemplateStatusInput;
    checklist?: InspectionTemplateItemInput[];
  },
) {
  return apiRequest<InspectionTemplate>(`/admin/inspection-templates/${id}`, {
    method: "PUT",
    token,
    body: input,
  });
}

export function deleteInspectionTemplate(token: string, id: string) {
  return apiRequest<InspectionTemplate>(`/admin/inspection-templates/${id}`, {
    method: "DELETE",
    token,
  });
}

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

