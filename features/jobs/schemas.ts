import { z } from "zod";

/**
 * Sibling `egms-docs` was unavailable in this environment. Values follow
 * `lib/api/admin.ts` (`listJobSchedules`, `upsertJobSchedule`) and
 * `lib/api/types.ts` (`JobSchedule`).
 */
export const JOBS_LIST_PAGE_DEFAULT = 1;
export const JOBS_LIST_LIMIT_DEFAULT = 20;
export const JOBS_LIST_LIMIT_MAX = 100;
export const JOB_SCHEDULE_TIMEZONE_DEFAULT = "Africa/Addis_Ababa";

const optionalText = z.string().optional();

export const jobScheduleSchema = z
  .object({
    id: optionalText,
    jobCode: z.string().min(1),
    cron: z.string().min(1),
    timezone: optionalText,
    enabled: z.boolean().optional(),
  })
  .passthrough();

export const upsertJobScheduleInputSchema = z.object({
  jobCode: z.string().min(1),
  cron: z.string().min(1),
  timezone: optionalText,
  enabled: z.boolean().optional(),
});

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(JOBS_LIST_LIMIT_MAX).optional());

export const listJobsQuerySchema = z
  .object({
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? JOBS_LIST_LIMIT_DEFAULT;
    return {
      page: query.page ?? JOBS_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;

export function parseListJobsQuery(input: unknown) {
  return listJobsQuerySchema.parse(input);
}

export function safeParseListJobsQuery(input: unknown) {
  return listJobsQuerySchema.safeParse(input);
}

export function safeParseUpsertJobScheduleInput(input: unknown) {
  return upsertJobScheduleInputSchema.safeParse(input);
}

export function safeParseJobSchedule(input: unknown) {
  return jobScheduleSchema.safeParse(input);
}
