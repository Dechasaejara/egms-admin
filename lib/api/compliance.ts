import "server-only";

import { randomUUID } from "crypto";
import { cache } from "react";
import { apiListAll, apiPage, apiRequest } from "@/lib/api/client";
import type { SuspiciousReportStatus } from "@/lib/workflow";
import type {
  ComplianceAlert,
  ComplianceCase,
  Paginated,
  SuspiciousReport,
} from "@/lib/api/types";

export function listComplianceAlerts(
  token: string,
  filters: { status?: string; organizationId?: string } = {},
) {
  return apiListAll<ComplianceAlert>("/compliance/alerts", {
    token,
    query: {
      status: filters.status || undefined,
      organizationId: filters.organizationId || undefined,
    },
  });
}

export function listComplianceAlertsPage(
  token: string,
  filters: {
    status?: string;
    organizationId?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<ComplianceAlert>> {
  return apiPage<ComplianceAlert>("/compliance/alerts", {
    token,
    query: {
      status: filters.status || undefined,
      organizationId: filters.organizationId || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export const getComplianceAlert = cache(async function getComplianceAlert(
  token: string,
  id: string,
) {
  return apiRequest<ComplianceAlert>(`/compliance/alerts/${id}`, { token });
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
  filters: { status?: string; organizationId?: string } = {},
) {
  return apiListAll<ComplianceCase>("/compliance/cases", {
    token,
    query: {
      status: filters.status || undefined,
      organizationId: filters.organizationId || undefined,
    },
  });
}

export function listComplianceCasesPage(
  token: string,
  filters: {
    status?: string;
    organizationId?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<Paginated<ComplianceCase>> {
  return apiPage<ComplianceCase>("/compliance/cases", {
    token,
    query: {
      status: filters.status || undefined,
      organizationId: filters.organizationId || undefined,
      page: filters.page,
      limit: filters.pageSize,
    },
  });
}

export function listOfficerComplianceCases(token: string) {
  return apiListAll<ComplianceCase>("/compliance/officer/cases", { token });
}

export function listOfficerComplianceCasesPage(
  token: string,
  filters: { page?: number; pageSize?: number } = {},
): Promise<Paginated<ComplianceCase>> {
  return apiPage<ComplianceCase>("/compliance/officer/cases", {
    token,
    query: {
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

export const getSuspiciousReport = cache(async function getSuspiciousReport(
  token: string,
  id: string,
) {
  return apiRequest<SuspiciousReport>(`/compliance/suspicious-reports/${id}`, {
    token,
  });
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
