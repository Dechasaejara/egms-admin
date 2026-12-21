import "server-only";

import { randomUUID } from "crypto";
import { cache } from "react";
import { ApiError, apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type { SuspiciousReportStatus } from "@/lib/workflow";
import type {
  ComplianceAlert,
  ComplianceCase,
  Paginated,
  SuspiciousReport,
} from "@/lib/api/types";

export function listComplianceAlerts(
  token: string,
  filters: { status?: string; severity?: string } = {},
) {
  return apiListAll<ComplianceAlert>("/compliance/alerts", {
    token,
    query: {
      status: filters.status || undefined,
      severity: filters.severity || undefined,
    },
  });
}

export function listComplianceAlertsPage(
  token: string,
  filters: {
    status?: string;
    severity?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<ComplianceAlert>> {
  return apiPage<ComplianceAlert>("/compliance/alerts", {
    token,
    query: {
      status: filters.status || undefined,
      severity: filters.severity || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

/** OpenAPI has no `GET /compliance/alerts/{id}`; resolve the row from the list. */
export const findComplianceAlert = cache(async function findComplianceAlert(
  token: string,
  id: string,
) {
  const rows = await listComplianceAlerts(token);
  const alert = rows.find((row) => row.id === id);
  if (!alert) {
    throw new ApiError(404, "NOT_FOUND", "Compliance alert not found");
  }
  return alert;
});

export function acknowledgeComplianceAlert(token: string, id: string) {
  return apiRequest<ComplianceAlert>(`/compliance/alerts/${id}/acknowledge`, {
    method: "POST",
    token,
  });
}

export function escalateComplianceAlert(token: string, id: string) {
  return apiRequest<{ alert: ComplianceAlert; case: ComplianceCase }>(
    `/compliance/alerts/${id}/escalate`,
    { method: "POST", token },
  );
}

export function listComplianceCases(
  token: string,
  filters: { status?: string } = {},
) {
  return apiListAll<ComplianceCase>("/compliance/cases", {
    token,
    query: { status: filters.status || undefined },
  });
}

export function listComplianceCasesPage(
  token: string,
  filters: {
    status?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<ComplianceCase>> {
  return apiPage<ComplianceCase>("/compliance/cases", {
    token,
    query: {
      status: filters.status || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export function listOfficerComplianceCases(
  token: string,
  filters: { status?: string } = {},
) {
  return apiListAll<ComplianceCase>("/compliance/officer/cases", {
    token,
    query: { status: filters.status || undefined },
  });
}

export function listOfficerComplianceCasesPage(
  token: string,
  filters: { status?: string; page?: number; pageSize?: number } = {},
): Promise<Paginated<ComplianceCase>> {
  return apiPage<ComplianceCase>("/compliance/officer/cases", {
    token,
    query: {
      status: filters.status || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export const getComplianceCase = cache(async function getComplianceCase(
  token: string,
  id: string,
) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}`, { token });
});

export function assignComplianceCase(
  token: string,
  id: string,
  input: { officerUserId: string },
) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}/assign`, {
    method: "POST",
    token,
    body: input,
    idempotencyKey: randomUUID(),
  });
}

export function resolveComplianceCase(
  token: string,
  id: string,
  input: { resolution: string },
) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}/resolve`, {
    method: "POST",
    token,
    body: input,
    idempotencyKey: randomUUID(),
  });
}

export function closeComplianceCase(token: string, id: string, reason?: string) {
  return apiRequest<ComplianceCase>(`/compliance/cases/${id}/close`, {
    method: "POST",
    token,
    body: reason ? { reason } : undefined,
    idempotencyKey: randomUUID(),
  });
}

export function listSuspiciousReports(
  token: string,
  filters: { status?: string } = {},
) {
  return apiListAll<SuspiciousReport>("/compliance/suspicious-reports", {
    token,
    query: { status: filters.status || undefined },
  });
}

export function listSuspiciousReportsPage(
  token: string,
  filters: { status?: string; page?: number; pageSize?: number } = {},
): Promise<Paginated<SuspiciousReport>> {
  return apiPage<SuspiciousReport>("/compliance/suspicious-reports", {
    token,
    query: {
      status: filters.status || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

/** OpenAPI documents only `PATCH /compliance/suspicious-reports/{id}`; resolve the row from the list. */
export const findSuspiciousReport = cache(async function findSuspiciousReport(
  token: string,
  id: string,
) {
  const rows = await listSuspiciousReports(token);
  const report = rows.find((row) => row.id === id);
  if (!report) {
    throw new ApiError(404, "NOT_FOUND", "Suspicious report not found");
  }
  return report;
});

export function updateSuspiciousReport(
  token: string,
  id: string,
  input: { status: SuspiciousReportStatus },
) {
  return apiRequest<SuspiciousReport>(`/compliance/suspicious-reports/${id}`, {
    method: "PATCH",
    token,
    body: input,
  });
}
