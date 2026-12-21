import "server-only";
import { apiDownload, apiRequest } from "@/lib/api/client";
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
    actorUserId?: string;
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
      actorUserId: filters.actorUserId,
      page: filters.page,
      limit: filters.pageSize,
    },
  }).then(normalizeAuditPage);
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function rowsToCsv(rows: Record<string, unknown>[]) {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const header = keys.map(csvCell).join(",");
  const body = rows.map((row) => keys.map((key) => csvCell(row[key])).join(","));
  return [header, ...body].join("\n");
}

function exportRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object");
  }
  if (payload && typeof payload === "object" && Array.isArray((payload as { data?: unknown }).data)) {
    return ((payload as { data: unknown[] }).data).filter(
      (row): row is Record<string, unknown> => Boolean(row) && typeof row === "object",
    );
  }
  return [];
}

export async function exportAuditEvents(
  token: string,
  filters: { from: string; to: string; organizationId?: string },
) {
  const file = await apiDownload("/admin/audit-events/export", {
    token,
    query: filters,
  });
  const contentType = file.contentType.toLowerCase();
  if (contentType.includes("csv") || contentType.includes("text/plain")) {
    return {
      blob: file.blob,
      contentType: "text/csv; charset=utf-8",
      filename: file.filename.endsWith(".csv") ? file.filename : "audit-events.csv",
    };
  }
  const text = await file.blob.text();
  let payload: unknown = text;
  try {
    payload = JSON.parse(text);
  } catch {
    payload = text;
  }
  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    "data" in payload
  ) {
    payload = (payload as { data: unknown }).data;
  }
  const csv = rowsToCsv(exportRows(payload));
  return {
    blob: new Blob([csv], { type: "text/csv; charset=utf-8" }),
    contentType: "text/csv; charset=utf-8",
    filename: "audit-events.csv",
  };
}
