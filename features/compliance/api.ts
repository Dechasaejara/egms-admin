import "server-only";
import { randomUUID } from "crypto";
import { cache } from "react";
import {
  ApiError,
  apiListAll,
  apiPage,
  apiRequest,
} from "@/lib/api/client";
import {
  assignComplianceCaseInputSchema,
  closeComplianceCaseInputSchema,
  complianceAlertSchema,
  complianceCaseSchema,
  listComplianceAlertsQuerySchema,
  listComplianceCasesQuerySchema,
  listOfficerComplianceCasesQuerySchema,
  listSuspiciousReportsQuerySchema,
  resolveComplianceCaseInputSchema,
  suspiciousReportSchema,
  updateSuspiciousReportInputSchema,
  type AssignComplianceCaseInputValue,
  type CloseComplianceCaseInputValue,
  type ListComplianceAlertsQuery,
  type ListComplianceCasesQuery,
  type ListOfficerComplianceCasesQuery,
  type ListSuspiciousReportsQuery,
  type ResolveComplianceCaseInputValue,
  type UpdateSuspiciousReportInputValue,
} from "@/features/compliance/schemas";
import type { SuspiciousReportStatus } from "@/features/workflows/workflow";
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

function logComplianceParseFailure(scope: string, error: unknown) {
  console.error(`Compliance ${scope} failed schema parse`, error);
}

function keepAlert(scope: string, alert: ComplianceAlert): ComplianceAlert {
  const parsed = complianceAlertSchema.safeParse(alert);
  if (!parsed.success) {
    logComplianceParseFailure(scope, parsed.error.flatten());
  }
  return alert;
}

function keepCase(scope: string, item: ComplianceCase): ComplianceCase {
  const parsed = complianceCaseSchema.safeParse(item);
  if (!parsed.success) {
    logComplianceParseFailure(scope, parsed.error.flatten());
  }
  return item;
}

function keepReport(scope: string, report: SuspiciousReport): SuspiciousReport {
  const parsed = suspiciousReportSchema.safeParse(report);
  if (!parsed.success) {
    logComplianceParseFailure(scope, parsed.error.flatten());
  }
  return report;
}

export async function listComplianceAlertsForFeature(
  token: string,
  filters: ListComplianceAlertsQuery | Record<string, unknown> = {},
): Promise<Paginated<ComplianceAlert>> {
  const query = listComplianceAlertsQuerySchema.parse(filters);
  const page = await listComplianceAlertsPage(token, {
    status: query.status,
    severity: query.severity,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepAlert("alert list row", row)),
  };
}

export async function getComplianceAlertForFeature(
  token: string,
  id: string,
): Promise<ComplianceAlert> {
  const alert = await findComplianceAlert(token, id);
  return keepAlert("alert detail", alert);
}

export async function listComplianceCasesForFeature(
  token: string,
  filters: ListComplianceCasesQuery | Record<string, unknown> = {},
): Promise<Paginated<ComplianceCase>> {
  const query = listComplianceCasesQuerySchema.parse(filters);
  const page = await listComplianceCasesPage(token, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepCase("case list row", row)),
  };
}

export async function listOfficerComplianceCasesForFeature(
  token: string,
  filters: ListOfficerComplianceCasesQuery | Record<string, unknown> = {},
): Promise<Paginated<ComplianceCase>> {
  const query = listOfficerComplianceCasesQuerySchema.parse(filters);
  const page = await listOfficerComplianceCasesPage(token, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepCase("officer case list row", row)),
  };
}

export async function getComplianceCaseForFeature(
  token: string,
  id: string,
): Promise<ComplianceCase> {
  const item = await getComplianceCase(token, id);
  return keepCase("case detail", item);
}

export async function listSuspiciousReportsForFeature(
  token: string,
  filters: ListSuspiciousReportsQuery | Record<string, unknown> = {},
): Promise<Paginated<SuspiciousReport>> {
  const query = listSuspiciousReportsQuerySchema.parse(filters);
  const page = await listSuspiciousReportsPage(token, {
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepReport("report list row", row)),
  };
}

export async function getSuspiciousReportForFeature(
  token: string,
  id: string,
): Promise<SuspiciousReport> {
  const report = await findSuspiciousReport(token, id);
  return keepReport("report detail", report);
}

export function acknowledgeComplianceAlertForFeature(token: string, id: string) {
  return acknowledgeComplianceAlert(token, id);
}

export function escalateComplianceAlertForFeature(token: string, id: string) {
  return escalateComplianceAlert(token, id);
}

export function assignComplianceCaseForFeature(
  token: string,
  id: string,
  input: AssignComplianceCaseInputValue,
) {
  return assignComplianceCase(
    token,
    id,
    assignComplianceCaseInputSchema.parse(input),
  );
}

export function resolveComplianceCaseForFeature(
  token: string,
  id: string,
  input: ResolveComplianceCaseInputValue,
) {
  return resolveComplianceCase(
    token,
    id,
    resolveComplianceCaseInputSchema.parse(input),
  );
}

export function closeComplianceCaseForFeature(
  token: string,
  id: string,
  input: CloseComplianceCaseInputValue = {},
) {
  const parsed = closeComplianceCaseInputSchema.parse(input);
  return closeComplianceCase(token, id, parsed.reason);
}

export function updateSuspiciousReportForFeature(
  token: string,
  id: string,
  input: UpdateSuspiciousReportInputValue,
) {
  return updateSuspiciousReport(
    token,
    id,
    updateSuspiciousReportInputSchema.parse(input),
  );
}

