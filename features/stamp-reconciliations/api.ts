import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import {
  acknowledgeReconciliationInputSchema,
  listStampReconciliationsQuerySchema,
  resolveReconciliationInputSchema,
  stampReconciliationSchema,
  type AcknowledgeReconciliationInputValue,
  type ListStampReconciliationsQuery,
  type ResolveReconciliationInputValue,
} from "@/features/stamp-reconciliations/schemas";
import type { StampReconciliation, Paginated } from "@/lib/api/types";

export function listOrganizationStampReconciliations(
  token: string,
  organizationId: string,
) {
  return apiListAll<StampReconciliation>(
    `/organizations/${organizationId}/stamp-reconciliations`,
    { token },
  );
}

export function listStampReconciliations(
  token: string,
  filters: { status?: string } = {},
) {
  return apiListAll<StampReconciliation>("/admin/stamp-reconciliations", {
    token,
    query: filters,
  });
}

export function runStampReconciliations(token: string) {
  return apiRequest<unknown>("/admin/stamp-reconciliations/run", {
    method: "POST",
    token,
  });
}

export function acknowledgeStampReconciliation(
  token: string,
  id: string,
  notes?: string,
) {
  return apiRequest<StampReconciliation>(
    `/admin/stamp-reconciliations/${id}/acknowledge`,
    { method: "POST", token, body: notes ? { notes } : {} },
  );
}

export function resolveStampReconciliation(
  token: string,
  id: string,
  notes?: string,
) {
  return apiRequest<StampReconciliation>(
    `/admin/stamp-reconciliations/${id}/resolve`,
    { method: "POST", token, body: notes ? { notes } : {} },
  );
}

function logReconciliationParseFailure(scope: string, error: unknown) {
  console.error(`Stamp reconciliation ${scope} failed schema parse`, error);
}

function keepRow(
  scope: string,
  row: StampReconciliation,
): StampReconciliation {
  const parsed = stampReconciliationSchema.safeParse(row);
  if (!parsed.success) {
    logReconciliationParseFailure(scope, parsed.error.flatten());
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

/**
 * Live national list: GET `/admin/stamp-reconciliations`.
 * `apiListAll` walks the gateway with `page` + `limit`. The feature then
 * slices to the URL page because the live client returns the full walk.
 */
export async function listStampReconciliationsForFeature(
  token: string,
  filters: ListStampReconciliationsQuery | Record<string, unknown> = {},
): Promise<Paginated<StampReconciliation>> {
  const query = listStampReconciliationsQuerySchema.parse(filters);
  const rows = await listStampReconciliations(token, {
    status: query.status,
  });
  return paginateRows(
    rows.map((row) => keepRow("national list row", row)),
    query.page,
    query.pageSize,
  );
}

/**
 * Org list: the gateway call sends no `status` query, so the status filter
 * and pagination are applied locally over the full walk (not a double filter).
 */
export async function listOrganizationStampReconciliationsForFeature(
  token: string,
  organizationId: string,
  filters: ListStampReconciliationsQuery | Record<string, unknown> = {},
): Promise<Paginated<StampReconciliation>> {
  const query = listStampReconciliationsQuerySchema.parse(filters);
  const rows = await listOrganizationStampReconciliations(token, organizationId);
  const filtered = query.status
    ? rows.filter(
        (item) => (item.status ?? "").toUpperCase() === query.status,
      )
    : rows;
  return paginateRows(
    filtered.map((row) => keepRow("organization list row", row)),
    query.page,
    query.pageSize,
  );
}

export async function listAllStampReconciliationsForFeature(
  token: string,
  filters: { status?: string } = {},
): Promise<StampReconciliation[]> {
  const rows = await listStampReconciliations(token, filters);
  return rows.map((row) => keepRow("national list", row));
}

export async function listAllOrganizationStampReconciliationsForFeature(
  token: string,
  organizationId: string,
): Promise<StampReconciliation[]> {
  const rows = await listOrganizationStampReconciliations(token, organizationId);
  return rows.map((row) => keepRow("organization list", row));
}

export async function getStampReconciliationForFeature(
  token: string,
  id: string,
  scope: { national: boolean; organizationId?: string },
): Promise<StampReconciliation | undefined> {
  const rows = scope.national
    ? await listAllStampReconciliationsForFeature(token)
    : scope.organizationId
      ? await listAllOrganizationStampReconciliationsForFeature(
          token,
          scope.organizationId,
        )
      : [];
  return rows.find((item) => item.id === id);
}

export function runStampReconciliationsForFeature(token: string) {
  return runStampReconciliations(token);
}

export function acknowledgeStampReconciliationForFeature(
  token: string,
  id: string,
  input: AcknowledgeReconciliationInputValue = {},
) {
  const parsed = acknowledgeReconciliationInputSchema.parse(input);
  return acknowledgeStampReconciliation(token, id, parsed.notes);
}

export function resolveStampReconciliationForFeature(
  token: string,
  id: string,
  input: ResolveReconciliationInputValue,
) {
  const parsed = resolveReconciliationInputSchema.parse(input);
  return resolveStampReconciliation(token, id, parsed.notes);
}

