import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import {
  createFieldOfficerInputSchema,
  fieldOfficerSchema,
  listFieldOfficersQuerySchema,
  patchFieldOfficerStatusInputSchema,
  type ListFieldOfficersQuery,
} from "@/features/field-officers/schemas";
import type { AuthUser, Paginated } from "@/lib/api/types";
import type { FieldOfficerListStatus } from "@/features/field-officers/field-officers-list-query";

export type FieldOfficerCreateInput = {
  username: string;
  email: string;
  phone?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  preferredLanguageId?: string;
};

export type FieldOfficerStatusInput = {
  status: FieldOfficerListStatus;
  reason?: string;
};

/**
 * Wave 10 / gateway: GET /field-officers uses `page` + `limit` (not `pageSize`).
 * Documented filters: optional `status` only (egms-docs 07). No search/sort.
 * Bare GET works; `pageSize` (or dual pageSize+limit) → 400.
 */
export function listAllFieldOfficers(token: string, filters: { status?: string } = {}) {
  return apiListAll<AuthUser>("/field-officers", {
    token,
    query: { status: filters.status },
  });
}

export function listFieldOfficersPage(
  token: string,
  filters: { status?: string; page?: number; pageSize?: number } = {},
) {
  return apiPage<AuthUser>("/field-officers", {
    token,
    query: {
      status: filters.status,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export function getFieldOfficer(token: string, id: string) {
  return apiRequest<AuthUser>(`/field-officers/${id}`, { token });
}

export function createFieldOfficer(token: string, input: FieldOfficerCreateInput) {
  return apiRequest<AuthUser>("/field-officers", {
    method: "POST",
    token,
    body: input,
  });
}

export function patchFieldOfficerStatus(
  token: string,
  id: string,
  input: FieldOfficerStatusInput,
) {
  return apiRequest<AuthUser>(`/field-officers/${id}/status`, {
    method: "PATCH",
    token,
    body: input,
  });
}

function logFieldOfficerParseFailure(scope: string, error: unknown) {
  console.error(`Field officer ${scope} failed schema parse`, error);
}

function keepFieldOfficer(scope: string, officer: AuthUser): AuthUser {
  const parsed = fieldOfficerSchema.safeParse(officer);
  if (!parsed.success) {
    logFieldOfficerParseFailure(scope, parsed.error.flatten());
  }
  return officer;
}

export async function listFieldOfficersForFeature(
  token: string,
  filters: ListFieldOfficersQuery | Record<string, unknown> = {},
): Promise<Paginated<AuthUser>> {
  const query = listFieldOfficersQuerySchema.parse(filters);
  const page = await listFieldOfficersPage(token, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((officer) => keepFieldOfficer("list row", officer)),
  };
}

export async function getFieldOfficerForFeature(
  token: string,
  id: string,
): Promise<AuthUser> {
  const officer = await getFieldOfficer(token, id);
  return keepFieldOfficer("detail", officer);
}

export function createFieldOfficerForFeature(
  token: string,
  input: FieldOfficerCreateInput,
) {
  return createFieldOfficer(token, createFieldOfficerInputSchema.parse(input));
}

export function patchFieldOfficerStatusForFeature(
  token: string,
  id: string,
  input: FieldOfficerStatusInput,
) {
  const parsed = patchFieldOfficerStatusInputSchema.parse({
    status:
      typeof input.status === "string"
        ? input.status.trim().toUpperCase()
        : input.status,
    reason: input.reason,
  });
  return patchFieldOfficerStatus(token, id, parsed);
}

