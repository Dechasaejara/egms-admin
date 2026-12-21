import "server-only";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";
import type { FieldOfficerListStatus } from "@/lib/field-officers-list-query";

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
