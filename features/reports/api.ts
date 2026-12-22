import "server-only";
import { randomUUID } from "crypto";
import {
  apiDownload,
  apiListAll,
  apiPage,
  apiRequest,
} from "@/lib/api/client";
import {
  listReportJobsQuerySchema,
  reportDefinitionSchema,
  reportJobSchema,
  type ListReportJobsQuery,
} from "@/features/reports/schemas";
import type {
  Paginated,
  ReportDefinition,
  ReportJob,
  ReportRunInput,
  ReportRunResult,
} from "@/lib/api/types";

export function listReportDefinitions(token: string) {
  return apiListAll<ReportDefinition>("/reports/definitions", { token });
}

export function runReport(token: string, code: string, input: ReportRunInput) {
  return apiRequest<ReportRunResult>(`/reports/${encodeURIComponent(code)}/run`, {
    method: "POST",
    token,
    body: input,
    idempotencyKey: randomUUID(),
  });
}

export function listReportJobs(token: string, query?: { page?: number; pageSize?: number }) {
  return apiPage<ReportJob>("/reports/jobs", { token, query });
}

export function getReportJob(token: string, id: string) {
  return apiRequest<ReportJob>(`/reports/jobs/${encodeURIComponent(id)}`, { token });
}

export async function downloadReportJob(token: string, id: string) {
  const file = await apiDownload(`/reports/jobs/${encodeURIComponent(id)}/download`, {
    token,
  });
  return {
    ...file,
    filename: file.filename === "download" ? `report-${id}.csv` : file.filename,
  };
}

function logReportParseFailure(scope: string, error: unknown) {
  console.error(`Report ${scope} failed schema parse`, error);
}

function keepDefinition(
  scope: string,
  row: ReportDefinition,
): ReportDefinition {
  const parsed = reportDefinitionSchema.safeParse(row);
  if (!parsed.success) {
    logReportParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function keepJob(scope: string, row: ReportJob): ReportJob {
  const parsed = reportJobSchema.safeParse(row);
  if (!parsed.success) {
    logReportParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

export async function listReportDefinitionsForFeature(
  token: string,
): Promise<ReportDefinition[]> {
  const rows = await listReportDefinitions(token);
  return rows.map((row) => keepDefinition("definition list row", row));
}

/**
 * Gateway list: GET `/reports/jobs` with `page` + `limit`.
 * `pageSize` is the UI alias; the SSoT client maps it onto `limit`.
 */
export async function listReportJobsForFeature(
  token: string,
  filters: ListReportJobsQuery | Record<string, unknown> = {},
): Promise<Paginated<ReportJob>> {
  const query = listReportJobsQuerySchema.parse(filters);
  const page = await listReportJobs(token, {
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    ...page,
    data: page.data.map((row) => keepJob("job list row", row)),
  };
}

export async function getReportJobForFeature(
  token: string,
  id: string,
): Promise<ReportJob> {
  return keepJob("job detail", await getReportJob(token, id));
}
