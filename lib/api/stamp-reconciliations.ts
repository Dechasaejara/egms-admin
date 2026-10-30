import "server-only";
import { apiListAll, apiRequest } from "@/lib/api/client";
import type { StampReconciliation } from "@/lib/api/types";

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
