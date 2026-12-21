import "server-only";

import {
  acknowledgeComplianceAlert,
  assignComplianceCase,
  closeComplianceCase,
  escalateComplianceAlert,
  getComplianceAlert,
  getComplianceCase,
  getSuspiciousReport,
  listComplianceAlertsPage,
  listComplianceCasesPage,
  listOfficerComplianceCasesPage,
  listSuspiciousReportsPage,
  resolveComplianceCase,
  updateSuspiciousReport,
} from "@/lib/api/compliance";
import type {
  ComplianceAlert,
  ComplianceCase,
  Paginated,
  SuspiciousReport,
} from "@/lib/api/types";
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
    organizationId: query.organizationId,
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
  const alert = await getComplianceAlert(token, id);
  return keepAlert("alert detail", alert);
}

export async function listComplianceCasesForFeature(
  token: string,
  filters: ListComplianceCasesQuery | Record<string, unknown> = {},
): Promise<Paginated<ComplianceCase>> {
  const query = listComplianceCasesQuerySchema.parse(filters);
  const page = await listComplianceCasesPage(token, {
    status: query.status,
    organizationId: query.organizationId,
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
  const report = await getSuspiciousReport(token, id);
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

export {
  acknowledgeComplianceAlert,
  assignComplianceCase,
  closeComplianceCase,
  escalateComplianceAlert,
  getComplianceAlert,
  getComplianceCase,
  getSuspiciousReport,
  listComplianceAlerts,
  listComplianceAlertsPage,
  listComplianceCases,
  listComplianceCasesPage,
  listOfficerComplianceCases,
  listOfficerComplianceCasesPage,
  listSuspiciousReports,
  listSuspiciousReportsPage,
  resolveComplianceCase,
  updateSuspiciousReport,
} from "@/lib/api/compliance";
