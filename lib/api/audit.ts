import "server-only";
import { apiPage } from "@/lib/api/client";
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
