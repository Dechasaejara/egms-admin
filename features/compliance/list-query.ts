import {
  DEFAULT_PAGE_SIZE,
  parseListPagination,
} from "@/lib/list-pagination";
import {
  COMPLIANCE_ALERT_LIST_DEFAULT_STATUS,
  parseComplianceAlertListStatus,
  parseComplianceCaseListStatus,
  parseComplianceSeverity,
  parseSuspiciousReportListStatus,
  SUSPICIOUS_REPORT_LIST_DEFAULT_STATUS,
  type ComplianceAlertStatusValue,
  type ComplianceCaseStatusValue,
  type ComplianceSeverityValue,
  type SuspiciousReportListStatusValue,
} from "@/features/compliance/schemas";

export type ComplianceAlertsListUrlQuery = {
  status: ComplianceAlertStatusValue;
  severity?: ComplianceSeverityValue;
  page: number;
  pageSize: number;
};

export type ComplianceCasesListUrlQuery = {
  status?: ComplianceCaseStatusValue;
  page: number;
  pageSize: number;
};

export type SuspiciousReportsListUrlQuery = {
  status: SuspiciousReportListStatusValue;
  page: number;
  pageSize: number;
};

function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parseComplianceAlertsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ComplianceAlertsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    status:
      parseComplianceAlertListStatus(one(searchParams.status)) ??
      COMPLIANCE_ALERT_LIST_DEFAULT_STATUS,
    severity: parseComplianceSeverity(one(searchParams.severity)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

export function parseComplianceCasesListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ComplianceCasesListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    status: parseComplianceCaseListStatus(one(searchParams.status)),
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}

export function parseSuspiciousReportsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): SuspiciousReportsListUrlQuery {
  const pagination = parseListPagination(searchParams);
  return {
    status:
      parseSuspiciousReportListStatus(one(searchParams.status)) ??
      SUSPICIOUS_REPORT_LIST_DEFAULT_STATUS,
    page: pagination.page,
    pageSize: pagination.pageSize || DEFAULT_PAGE_SIZE,
  };
}
