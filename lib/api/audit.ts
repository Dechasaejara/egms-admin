import "server-only";
import { apiRequest } from "@/lib/api/client";
import type { AuditEventsPage, AuditEvent, PageInfo } from "@/lib/api/types";

const EMPTY_PAGE: PageInfo = {
  currentPage: 1,
  pageSize: 0,
  totalPages: 0,
  totalItems: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

function normalizeAuditPage(
  result: AuditEventsPage | AuditEvent[] | null | undefined,
): AuditEventsPage {
  if (Array.isArray(result)) {
    return {
      data: result,
      pageInfo: {
        currentPage: 1,
        pageSize: result.length,
        totalPages: 1,
        totalItems: result.length,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  }
  if (result && Array.isArray(result.data)) {
    return {
      data: result.data,
      pageInfo: result.pageInfo ?? EMPTY_PAGE,
      queryWindow: result.queryWindow,
    };
  }
  return { data: [], pageInfo: EMPTY_PAGE };
}

export function listAuditEventsPage(
  token: string,
  filters: {
    organizationId?: string;
    from?: string;
    to?: string;
    resourceType?: string;
    action?: string;
    page?: number;
    pageSize?: number;
  },
) {
  return apiRequest<AuditEventsPage | AuditEvent[] | null>("/admin/audit-events", {
    token,
    query: {
      organizationId: filters.organizationId,
      from: filters.from,
      to: filters.to,
      resourceType: filters.resourceType,
      action: filters.action,
      page: filters.page,
      pageSize: filters.pageSize,
    },
  }).then(normalizeAuditPage);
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