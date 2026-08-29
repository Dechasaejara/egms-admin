import "server-only";
import { apiList } from "@/lib/api/client";
import type { AuditEvent } from "@/lib/api/types";

export function listAuditEvents(
  token: string,
  filters: {
    organizationId?: string;
    resourceType: string;
    action: string;
  },
) {
  return apiList<AuditEvent>("/admin/audit-events", {
    token,
    query: {
      resourceType: filters.resourceType,
      action: filters.action,
      organizationId: filters.organizationId || undefined,
    },
  });
}
