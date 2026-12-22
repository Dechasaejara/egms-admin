import { z } from "zod";
import { statusLabel, type Locale } from "@/lib/i18n";

/**
 * Sibling `egms-docs` was unavailable in this environment. Values follow
 * `lib/api/platform.ts` (`ScheduleListFilters`, `ScheduleWindowInput`) and
 * `lib/api/types.ts` (`ScheduleRecurrence`, `ScheduleWindow`).
 */
export const SCHEDULES_LIST_PAGE_DEFAULT = 1;
export const SCHEDULES_LIST_LIMIT_DEFAULT = 20;
export const SCHEDULES_LIST_LIMIT_MAX = 100;

export const SCHEDULE_RECURRENCES = [
  "ONCE",
  "DAILY",
  "WEEKLY",
  "EVERY_N_DAYS",
] as const;
export const SCHEDULE_WINDOW_KINDS = ["CIP", "MAINTENANCE", "CHANGEOVER"] as const;
export const SCHEDULE_LIST_STATUSES = ["CANCELLED"] as const;
export const SCHEDULE_WINDOW_STATUSES = ["SUBMITTED", "CANCELLED"] as const;

export const scheduleRecurrenceSchema = z.enum(SCHEDULE_RECURRENCES);
export const scheduleWindowKindSchema = z.enum(SCHEDULE_WINDOW_KINDS);
export const scheduleListStatusSchema = z.enum(SCHEDULE_LIST_STATUSES);

const optionalText = z.string().optional();

export const scheduleWindowSchema = z
  .object({
    id: z.string().min(1),
    kind: z.string().optional(),
    recurrence: z.string().optional(),
    intervalDays: z.number().nullable().optional(),
    organizationId: optionalText,
    facilityId: z.string().nullable().optional(),
    productionLineId: z.string().nullable().optional(),
    startsAt: z.string().min(1),
    endsAt: z.string().nullable().optional(),
    durationMinutes: z.number().optional(),
    notes: z.string().nullable().optional(),
    status: z.string().optional(),
    scope: optionalText,
  })
  .passthrough();

export const createScheduleWindowInputSchema = z.object({
  organizationId: z.string().min(1),
  startsAt: z.string().min(1),
  durationMinutes: z.number().int().min(15).max(4320),
  facilityId: optionalText,
  productionLineId: optionalText,
  notes: optionalText,
  recurrence: scheduleRecurrenceSchema.optional(),
  intervalDays: z.number().int().min(1).optional(),
});

const optionalStatusQuery = z.preprocess((value) => {
  if (value == null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  if (typeof value === "string") return value.trim().toUpperCase();
  return value;
}, scheduleListStatusSchema.optional());

const optionalPositiveInt = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).optional());

const optionalLimit = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  return value;
}, z.coerce.number().int().min(1).max(SCHEDULES_LIST_LIMIT_MAX).optional());

export const listSchedulesQuerySchema = z
  .object({
    organizationId: z.string().min(1).optional(),
    facilityId: z.string().min(1).optional(),
    productionLineId: z.string().min(1).optional(),
    status: optionalStatusQuery,
    page: optionalPositiveInt,
    pageSize: optionalLimit,
    limit: optionalLimit,
  })
  .transform((query) => {
    const limit = query.limit ?? query.pageSize ?? SCHEDULES_LIST_LIMIT_DEFAULT;
    return {
      organizationId: query.organizationId,
      facilityId: query.facilityId,
      productionLineId: query.productionLineId,
      status: query.status,
      page: query.page ?? SCHEDULES_LIST_PAGE_DEFAULT,
      limit,
      pageSize: limit,
    };
  });

export type ScheduleRecurrenceValue = z.infer<typeof scheduleRecurrenceSchema>;
export type ListSchedulesQuery = z.infer<typeof listSchedulesQuerySchema>;

export function parseListSchedulesQuery(input: unknown) {
  return listSchedulesQuerySchema.parse(input);
}

export function safeParseListSchedulesQuery(input: unknown) {
  return listSchedulesQuerySchema.safeParse(input);
}

export function safeParseCreateScheduleWindowInput(input: unknown) {
  return createScheduleWindowInputSchema.safeParse(input);
}

export function scheduleStatusFacetOptions(locale: Locale) {
  return SCHEDULE_LIST_STATUSES.map((status) => ({
    value: status,
    label: statusLabel(locale, status),
  }));
}

