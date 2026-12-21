import "server-only";

import {
  getReportJob,
  listReportDefinitions,
  listReportJobs,
} from "@/lib/api/reports";
import type {
  Paginated,
  ReportDefinition,
  ReportJob,
} from "@/lib/api/types";
import {
  listReportJobsQuerySchema,
  reportDefinitionSchema,
  reportJobSchema,
  type ListReportJobsQuery,
} from "@/features/reports/schemas";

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

export { getReportJob, listReportDefinitions, listReportJobs };
