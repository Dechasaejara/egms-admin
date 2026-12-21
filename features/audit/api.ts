import "server-only";

import { exportAuditEvents, listAuditEventsPage } from "@/lib/api/audit";
import type { AuditEvent, AuditEventsPage } from "@/lib/api/types";
import {
  auditEventSchema,
  exportAuditEventsQuerySchema,
  listAuditEventsQuerySchema,
  type ExportAuditEventsQuery,
  type ListAuditEventsQuery,
} from "@/features/audit/schemas";

function logAuditParseFailure(scope: string, error: unknown) {
  console.error(`Audit ${scope} failed schema parse`, error);
}

function keepAuditEvent(scope: string, event: AuditEvent): AuditEvent {
  const parsed = auditEventSchema.safeParse(event);
  if (!parsed.success) {
    logAuditParseFailure(scope, parsed.error.flatten());
  }
  return event;
}

export async function listAuditEventsForFeature(
  token: string,
  filters: ListAuditEventsQuery | Record<string, unknown> = {},
): Promise<AuditEventsPage> {
  const query = listAuditEventsQuerySchema.parse(filters);
  const page = await listAuditEventsPage(token, {
    organizationId: query.organizationId,
    from: query.from,
    to: query.to,
    resourceType: query.resourceType,
    action: query.action,
    actorUserId: query.actorUserId,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepAuditEvent("list row", row)),
  };
}

export async function exportAuditEventsForFeature(
  token: string,
  filters: ExportAuditEventsQuery | Record<string, unknown>,
) {
  const query = exportAuditEventsQuerySchema.parse(filters);
  return exportAuditEvents(token, {
    from: query.from,
    to: query.to,
    organizationId: query.organizationId,
  });
}

export { exportAuditEvents, listAuditEventsPage } from "@/lib/api/audit";
