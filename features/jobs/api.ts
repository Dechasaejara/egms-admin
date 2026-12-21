import "server-only";

import { listJobSchedules } from "@/lib/api/admin";
import type { JobSchedule, Paginated } from "@/lib/api/types";
import {
  jobScheduleSchema,
  listJobsQuerySchema,
  type ListJobsQuery,
} from "@/features/jobs/schemas";

function logJobParseFailure(scope: string, error: unknown) {
  console.error(`Job schedule ${scope} failed schema parse`, error);
}

function keepJob(scope: string, row: JobSchedule): JobSchedule {
  const parsed = jobScheduleSchema.safeParse(row);
  if (!parsed.success) {
    logJobParseFailure(scope, parsed.error.flatten());
  }
  return row;
}

function paginateRows<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize) || 1);
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    data: rows.slice(start, start + pageSize),
    pageInfo: {
      currentPage,
      pageSize,
      totalPages,
      totalItems,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
}

export async function listJobSchedulesForFeature(
  token: string,
  filters: ListJobsQuery | Record<string, unknown> = {},
): Promise<Paginated<JobSchedule>> {
  const query = listJobsQuerySchema.parse(filters);
  const rows = await listJobSchedules(token);
  return paginateRows(
    rows.map((row) => keepJob("list row", row)),
    query.page,
    query.pageSize,
  );
}

export { listJobSchedules };
