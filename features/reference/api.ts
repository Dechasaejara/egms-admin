import "server-only";

import {
  createAdminReference,
  getAdminReference,
  listAdminReference,
  listAdminReferencePage,
  updateAdminReference,
} from "@/lib/api/admin";
import type {
  AdminReferenceResource,
  AdminReferenceRow,
  Paginated,
} from "@/lib/api/types";
import { findAdminReferenceRow } from "@/lib/reference-lookup";
import {
  adminReferenceResourceSchema,
  adminReferenceRowSchema,
  CATEGORY_API_RESOURCE,
  categoryRecordSchema,
  createCategoryInputSchema,
  listAdminReferenceQuerySchema,
  updateCategoryInputSchema,
  type CreateCategoryInputValue,
  type ListAdminReferenceQuery,
  type UpdateCategoryInputValue,
} from "@/features/reference/schemas";

function logReferenceParseFailure(scope: string, error: unknown) {
  console.error(`Reference ${scope} failed schema parse`, error);
}

function keepReferenceRow(
  scope: string,
  row: AdminReferenceRow,
): AdminReferenceRow {
  const parsed = adminReferenceRowSchema.safeParse(row);
  if (!parsed.success) {
    logReferenceParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function keepCategoryRow(
  scope: string,
  row: AdminReferenceRow,
): AdminReferenceRow {
  const parsed = categoryRecordSchema.safeParse(row);
  if (!parsed.success) {
    logReferenceParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

export async function listAdminReferencePageForFeature(
  token: string,
  resource: AdminReferenceResource,
  filters: ListAdminReferenceQuery | Record<string, unknown> = {},
): Promise<Paginated<AdminReferenceRow>> {
  const parsedResource = adminReferenceResourceSchema.parse(resource);
  const query = listAdminReferenceQuerySchema.parse(filters);
  const page = await listAdminReferencePage(token, parsedResource, {
    page: query.page,
    pageSize: query.pageSize,
  });
  const keep =
    parsedResource === CATEGORY_API_RESOURCE ? keepCategoryRow : keepReferenceRow;
  return {
    ...page,
    data: page.data.map((row) => keep("list row", row)),
  };
}

export async function listAdminReferenceForFeature(
  token: string,
  resource: AdminReferenceResource,
): Promise<AdminReferenceRow[]> {
  const parsedResource = adminReferenceResourceSchema.parse(resource);
  const rows = await listAdminReference(token, parsedResource);
  const keep =
    parsedResource === CATEGORY_API_RESOURCE ? keepCategoryRow : keepReferenceRow;
  return rows.map((row) => keep("collection row", row));
}

export async function getAdminReferenceForFeature(
  token: string,
  resource: AdminReferenceResource,
  id: string,
): Promise<AdminReferenceRow> {
  const parsedResource = adminReferenceResourceSchema.parse(resource);
  const row = await getAdminReference(token, parsedResource, id);
  return parsedResource === CATEGORY_API_RESOURCE
    ? keepCategoryRow("detail", row)
    : keepReferenceRow("detail", row);
}

export async function findAdminReferenceRowForFeature(
  token: string,
  resource: AdminReferenceResource,
  id: string,
): Promise<AdminReferenceRow | undefined> {
  const parsedResource = adminReferenceResourceSchema.parse(resource);
  const row = await findAdminReferenceRow(token, parsedResource, id);
  if (!row) return row;
  return parsedResource === CATEGORY_API_RESOURCE
    ? keepCategoryRow("detail lookup", row)
    : keepReferenceRow("detail lookup", row);
}

export async function listCategoriesPageForFeature(
  token: string,
  filters: ListAdminReferenceQuery | Record<string, unknown> = {},
) {
  return listAdminReferencePageForFeature(token, CATEGORY_API_RESOURCE, filters);
}

export async function listCategoriesForFeature(token: string) {
  return listAdminReferenceForFeature(token, CATEGORY_API_RESOURCE);
}

export async function findCategoryForFeature(token: string, id: string) {
  return findAdminReferenceRowForFeature(token, CATEGORY_API_RESOURCE, id);
}

export function createCategoryForFeature(
  token: string,
  input: CreateCategoryInputValue,
) {
  return createAdminReference(
    token,
    CATEGORY_API_RESOURCE,
    createCategoryInputSchema.parse(input),
  );
}

export function updateCategoryForFeature(
  token: string,
  id: string,
  input: UpdateCategoryInputValue,
) {
  return updateAdminReference(
    token,
    CATEGORY_API_RESOURCE,
    id,
    updateCategoryInputSchema.parse(input),
  );
}

export {
  createAdminReference,
  getAdminReference,
  listAdminReference,
  listAdminReferencePage,
  updateAdminReference,
} from "@/lib/api/admin";
