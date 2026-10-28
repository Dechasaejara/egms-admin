import "server-only";
import { apiPage, apiRequest } from "@/lib/api/client";
import type { AuditEvent } from "@/lib/api/types";

export function listAuditEventsPage(
  token: string,
  filters: {
    organizationId: string;
    resourceType?: string;
    action?: string;
    page?: number;
    pageSize?: number;
  },
) {
  return apiPage<AuditEvent>("/admin/audit-events", {
    token,
    query: filters,
  });
}

export function exportAuditEvents(
  token: string,
  filters: { from: string; to: string; organizationId?: string },
) {
  return apiRequest<unknown>("/admin/audit-events/export", {
    token,
    query: filters,
  });
}
