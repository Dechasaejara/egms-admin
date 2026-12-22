import { z } from "zod";
import { SUSPICIOUS_REPORT_STATUSES } from "@/features/workflows/workflow";

/**
 * Request DTO values follow live OpenAPI (`UpdateSuspiciousReportDto`,
 * `AssignComplianceCaseDto`, `ResolveComplianceCaseDto`, `CloseComplianceCaseDto`).
 * List status filters are not enumerated in OpenAPI and follow live list defaults.
 */
export const COMPLIANCE_ALERT_STATUSES = [
  "OPEN",
  "ACKNOWLEDGED",
  "UNDER_REVIEW",
  "ESCALATED",
] as const;

export const COMPLIANCE_ALERT_LIST_DEFAULT_STATUS = "OPEN" as const;

export const COMPLIANCE_CASE_STATUSES = [
  "ASSIGNED",
  "INVESTIGATION",
  "INSPECTION_REQUIRED",
  "ENFORCEMENT",
  "RESOLVED",
  "CLOSED",
] as const;

export const SUSPICIOUS_REPORT_LIST_STATUSES = [
  "RECEIVED",
  "TRIAGED",
  "LINKED_TO_CASE",
  "RESOLVED",
  "DISMISSED",
] as const;

export const SUSPICIOUS_REPORT_LIST_DEFAULT_STATUS = "RECEIVED" as const;

export { SUSPICIOUS_REPORT_STATUSES };

export const COMPLIANCE_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

export const COMPLIANCE_LIST_PAGE_DEFAULT = 1;
export const COMPLIANCE_LIST_LIMIT_DEFAULT = 20;
export const COMPLIANCE_LIST_LIMIT_MAX = 100;

export const complianceAlertStatusSchema = z.enum(COMPLIANCE_ALERT_STATUSES);
export const complianceCaseStatusSchema = z.enum(COMPLIANCE_CASE_STATUSES);
export const suspiciousReportListStatusSchema = z.enum(
  SUSPICIOUS_REPORT_LIST_STATUSES,
);
export const suspiciousReportUpdateStatusSchema = z.enum(
  SUSPICIOUS_REPORT_LIST_STATUSES,
);
export const complianceSeveritySchema = z.enum(COMPLIANCE_SEVERITIES);

const optionalText = z.string().optional();
const optionalNullableText = z.string().nullable().optional();

export const complianceAlertSchema = z
  .object({
    id: z.string().min(1),
    status: optionalText,
    severity: optionalText,
    title: optionalText,
    message: optionalText,
    ruleCode: optionalText,
    stampId: optionalText,
    caseId: optionalText,
    createdAt: optionalText,
    updatedAt: optionalText,
  })
  .passthrough();

export const complianceCaseSchema = z
  .object({
    id: z.string().min(1),
    status: optionalText,
    assignedOfficerUserId: optionalNullableText,
    resolution: optionalNullableText,
    alertId: optionalText,
    title: optionalText,
    createdAt: optionalText,
    updatedAt: optionalText,
  })
  .passthrough();

export const suspiciousReportSchema = z
  .object({
    id: z.string().min(1),
    publicReference: optionalText,
    identifier: optionalText,
    status: optionalText,
    reason: optionalText,
    description: optionalText,
    createdAt: optionalText,
  })
  .passthrough();

export const assignComplianceCaseInputSchema = z
  .object({
    officerUserId: z.string().min(1),
  })
  .strict();

export const resolveComplianceCaseInputSchema = z
  .object({
    resolution: z.string().min(1),
  })
  .strict();

export const closeComplianceCaseInputSchema = z
  .object({
    reason: z.string().min(1).optional(),
  })
  .strict();

export const updateSuspiciousReportInputSchema = z
  .object({
    status: suspiciousReportUpdateStatusSchema,
  })
  .strict();

const optionalStatusQuery = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => {
    if (value == null) return undefined;
    if (typeof value === "string" && value.trim() === "") return undefined;
    if (typeof value === "string") return value.trim().toUpperCase();
    return value;
  }, schema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(COMPLIANCE_LIST_LIMIT_MAX).optional());

function listPaginationTransform<T extends { page?: number; pageSize?: number; limit?: number }>(
  query: T,
) {
  const limit = query.limit ?? query.pageSize ?? COMPLIANCE_LIST_LIMIT_DEFAULT;
  return {
    ...query,
    page: query.page ?? COMPLIANCE_LIST_PAGE_DEFAULT,
    limit,
    pageSize: limit,
  };
}

const optionalSeverityQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, z.enum(COMPLIANCE_SEVERITIES).optional());

/** Live OpenAPI GET /compliance/alerts: status, severity (+ page/limit via conventions). */
export const listComplianceAlertsQuerySchema = z
  .object({
    status: optionalStatusQuery(complianceAlertStatusSchema),
    severity: optionalSeverityQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

/** Live OpenAPI GET /compliance/cases: status only (+ page/limit). */
export const listComplianceCasesQuerySchema = z
  .object({
    status: optionalStatusQuery(complianceCaseStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

/** Live OpenAPI GET /compliance/officer/cases: status (+ page/limit). */
export const listOfficerComplianceCasesQuerySchema = z
  .object({
    status: optionalStatusQuery(complianceCaseStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform(listPaginationTransform);

export const listSuspiciousReportsQuerySchema = z
  .object({
    status: optionalStatusQuery(suspiciousReportListStatusSchema),
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform(listPaginationTransform);

export type ComplianceSeverityValue = z.infer<typeof complianceSeveritySchema>;
export type ComplianceAlertStatusValue = z.infer<typeof complianceAlertStatusSchema>;
export type ComplianceCaseStatusValue = z.infer<typeof complianceCaseStatusSchema>;
export type SuspiciousReportListStatusValue = z.infer<
  typeof suspiciousReportListStatusSchema
>;
export type SuspiciousReportUpdateStatusValue = z.infer<
  typeof suspiciousReportUpdateStatusSchema
>;
export type ComplianceAlertRecord = z.infer<typeof complianceAlertSchema>;
export type ComplianceCaseRecord = z.infer<typeof complianceCaseSchema>;
export type SuspiciousReportRecord = z.infer<typeof suspiciousReportSchema>;
export type AssignComplianceCaseInputValue = z.infer<
  typeof assignComplianceCaseInputSchema
>;
export type ResolveComplianceCaseInputValue = z.infer<
  typeof resolveComplianceCaseInputSchema
>;
export type CloseComplianceCaseInputValue = z.infer<
  typeof closeComplianceCaseInputSchema
>;
export type UpdateSuspiciousReportInputValue = z.infer<
  typeof updateSuspiciousReportInputSchema
>;
export type ListComplianceAlertsQuery = z.infer<
  typeof listComplianceAlertsQuerySchema
>;
export type ListComplianceCasesQuery = z.infer<typeof listComplianceCasesQuerySchema>;
export type ListOfficerComplianceCasesQuery = z.infer<
  typeof listOfficerComplianceCasesQuerySchema
>;
export type ListSuspiciousReportsQuery = z.infer<
  typeof listSuspiciousReportsQuerySchema
>;

export function parseComplianceAlert(input: unknown) {
  return complianceAlertSchema.parse(input);
}

export function safeParseComplianceAlert(input: unknown) {
  return complianceAlertSchema.safeParse(input);
}

export function parseComplianceCase(input: unknown) {
  return complianceCaseSchema.parse(input);
}

export function safeParseComplianceCase(input: unknown) {
  return complianceCaseSchema.safeParse(input);
}

export function parseSuspiciousReport(input: unknown) {
  return suspiciousReportSchema.parse(input);
}

export function safeParseSuspiciousReport(input: unknown) {
  return suspiciousReportSchema.safeParse(input);
}

export function parseAssignComplianceCaseInput(input: unknown) {
  return assignComplianceCaseInputSchema.parse(input);
}

export function safeParseAssignComplianceCaseInput(input: unknown) {
  return assignComplianceCaseInputSchema.safeParse(input);
}

export function parseResolveComplianceCaseInput(input: unknown) {
  return resolveComplianceCaseInputSchema.parse(input);
}

export function safeParseResolveComplianceCaseInput(input: unknown) {
  return resolveComplianceCaseInputSchema.safeParse(input);
}

export function parseCloseComplianceCaseInput(input: unknown) {
  return closeComplianceCaseInputSchema.parse(input);
}

export function safeParseCloseComplianceCaseInput(input: unknown) {
  return closeComplianceCaseInputSchema.safeParse(input);
}

export function parseUpdateSuspiciousReportInput(input: unknown) {
  return updateSuspiciousReportInputSchema.parse(input);
}

export function safeParseUpdateSuspiciousReportInput(input: unknown) {
  return updateSuspiciousReportInputSchema.safeParse(input);
}

export function parseListComplianceAlertsQuery(input: unknown) {
  return listComplianceAlertsQuerySchema.parse(input);
}

export function safeParseListComplianceAlertsQuery(input: unknown) {
  return listComplianceAlertsQuerySchema.safeParse(input);
}

export function parseListComplianceCasesQuery(input: unknown) {
  return listComplianceCasesQuerySchema.parse(input);
}

export function safeParseListComplianceCasesQuery(input: unknown) {
  return listComplianceCasesQuerySchema.safeParse(input);
}

export function parseListOfficerComplianceCasesQuery(input: unknown) {
  return listOfficerComplianceCasesQuerySchema.parse(input);
}

export function safeParseListOfficerComplianceCasesQuery(input: unknown) {
  return listOfficerComplianceCasesQuerySchema.safeParse(input);
}

export function parseListSuspiciousReportsQuery(input: unknown) {
  return listSuspiciousReportsQuerySchema.parse(input);
}

export function safeParseListSuspiciousReportsQuery(input: unknown) {
  return listSuspiciousReportsQuerySchema.safeParse(input);
}

const ALERT_STATUS_SET = new Set<string>(COMPLIANCE_ALERT_STATUSES);
const CASE_STATUS_SET = new Set<string>(COMPLIANCE_CASE_STATUSES);
const REPORT_STATUS_SET = new Set<string>(SUSPICIOUS_REPORT_LIST_STATUSES);

export function parseComplianceAlertListStatus(
  value?: string | null,
): ComplianceAlertStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return ALERT_STATUS_SET.has(status)
    ? (status as ComplianceAlertStatusValue)
    : undefined;
}

const SEVERITY_SET = new Set<string>(COMPLIANCE_SEVERITIES);

export function parseComplianceSeverity(
  value?: string | null,
): ComplianceSeverityValue | undefined {
  const severity = value?.trim().toUpperCase();
  if (!severity) return undefined;
  return SEVERITY_SET.has(severity)
    ? (severity as ComplianceSeverityValue)
    : undefined;
}

export function parseComplianceCaseListStatus(
  value?: string | null,
): ComplianceCaseStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return CASE_STATUS_SET.has(status)
    ? (status as ComplianceCaseStatusValue)
    : undefined;
}

export function parseSuspiciousReportListStatus(
  value?: string | null,
): SuspiciousReportListStatusValue | undefined {
  const status = value?.trim().toUpperCase();
  if (!status) return undefined;
  return REPORT_STATUS_SET.has(status)
    ? (status as SuspiciousReportListStatusValue)
    : undefined;
}
