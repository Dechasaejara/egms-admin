import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable. Values follow
 * `lib/api/reports.ts` (`GET /reports/definitions`, `GET /reports/jobs`,
 * `GET /reports/jobs/{id}`, `POST /reports/{code}/run`),
 * `lib/api/types.ts` (`ReportDefinition`, `ReportJob`, `ReportRunInput`),
 * `components/reports/ReportJobPoller.tsx` job statuses, and
 * `lib/auth/permissions.ts` (`report:read`, `report:create`).
 */
export const REPORT_LIST_PAGE_DEFAULT = 1;
export const REPORT_LIST_LIMIT_DEFAULT = 20;
export const REPORT_LIST_LIMIT_MAX = 100;
export const REPORT_READ_PERMISSION = "report:read";
export const REPORT_CREATE_PERMISSION = "report:create";

export const REPORT_FORMATS = ["json", "csv"] as const;
export const REPORT_JOB_STATUSES = [
  "QUEUED",
  "COMPLETED",
  "FAILED",
  "EXPIRED",
  "CANCELLED",
] as const;

export const reportFormatSchema = z.enum(REPORT_FORMATS);
export const reportJobStatusSchema = z.enum(REPORT_JOB_STATUSES);

const optionalText = z.string().optional();

export const reportDefinitionSchema = z
  .object({
    code: z.string().min(1),
    name: optionalText,
    nameEn: optionalText,
    nameAm: optionalText,
    description: optionalText,
    descriptionEn: optionalText,
    descriptionAm: optionalText,
    requiredRole: optionalText,
    formats: z.array(z.string()).optional(),
  })
  .passthrough();

export const reportJobSchema = z
  .object({
    id: z.string().min(1),
    status: optionalText,
    reportCode: optionalText,
    jobCode: optionalText,
    format: optionalText,
    createdAt: optionalText,
    completedAt: optionalText,
    expiresAt: optionalText,
    downloadUrl: optionalText,
    error: optionalText,
  })
  .passthrough();

export const runReportInputSchema = z.object({
  format: reportFormatSchema,
  parameters: z.record(z.string()).optional(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(REPORT_LIST_LIMIT_MAX).optional());

export const listReportJobsQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .strict()
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? REPORT_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? REPORT_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ReportFormatValue = z.infer<typeof reportFormatSchema>;
export type ReportJobStatusValue = z.infer<typeof reportJobStatusSchema>;
export type ReportDefinitionRecord = z.infer<typeof reportDefinitionSchema>;
export type ReportJobRecord = z.infer<typeof reportJobSchema>;
export type RunReportInputValue = z.infer<typeof runReportInputSchema>;
export type ListReportJobsQuery = z.infer<typeof listReportJobsQuerySchema>;

export function parseReportDefinition(input: unknown) {
  return reportDefinitionSchema.parse(input);
}

export function safeParseReportDefinition(input: unknown) {
  return reportDefinitionSchema.safeParse(input);
}

export function parseReportJob(input: unknown) {
  return reportJobSchema.parse(input);
}

export function safeParseReportJob(input: unknown) {
  return reportJobSchema.safeParse(input);
}

export function parseListReportJobsQuery(input: unknown) {
  return listReportJobsQuerySchema.parse(input);
}

export function safeParseListReportJobsQuery(input: unknown) {
  return listReportJobsQuerySchema.safeParse(input);
}

export function safeParseRunReportInput(input: unknown) {
  return runReportInputSchema.safeParse(input);
}

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export type ReportsListUrlQuery = ListReportJobsQuery & {
  run?: string;
};

export function parseReportsListUrlQuery(
  searchParams: Record<string, string | string[] | undefined> = {},
): ReportsListUrlQuery {
  const parsed = safeParseListReportJobsQuery({
    page: one(searchParams.page),
    pageSize: one(searchParams.pageSize),
    limit: one(searchParams.limit),
  });
  const pagination = parsed.success
    ? parsed.data
    : parseListReportJobsQuery({});
  const run = one(searchParams.run)?.trim() || undefined;
  return { ...pagination, run };
}

