import {
  parseListReportJobsQuery,
  safeParseListReportJobsQuery,
  type ListReportJobsQuery,
} from "@/features/reports/schemas";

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
