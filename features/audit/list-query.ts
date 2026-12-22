import {
  AUDIT_LIST_LIMIT_DEFAULT,
} from "@/features/audit/schemas";
import {
  parseAuditDateRange,
  type AuditDateRange,
} from "@/features/audit/audit-query";
import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";

export type AuditListUrlQuery = AuditDateRange & {
  organizationId?: string;
  resourceType?: string;
  action?: string;
  actorUserId?: string;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseAuditListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): AuditListUrlQuery {
  const pagination = parseListPagination(searchParams);
  const range = parseAuditDateRange({
    from: one(searchParams.from),
    to: one(searchParams.to),
  });
  return {
    organizationId: one(searchParams.organizationId)?.trim() || undefined,
    from: range.from,
    to: range.to,
    resourceType: one(searchParams.resourceType)?.trim() || undefined,
    action: one(searchParams.action)?.trim() || undefined,
    actorUserId: one(searchParams.actorUserId)?.trim() || undefined,
    page: pagination.page,
    pageSize:
      pagination.pageSize || DEFAULT_PAGE_SIZE || AUDIT_LIST_LIMIT_DEFAULT,
  };
}
