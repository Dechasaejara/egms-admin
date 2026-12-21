import { describe, expect, it } from "vitest";
import {
  SCHEDULE_LIST_STATUSES,
  SCHEDULE_RECURRENCES,
  SCHEDULE_WINDOW_KINDS,
  createScheduleWindowInputSchema,
  listSchedulesQuerySchema,
  parseListSchedulesQuery,
  safeParseCreateScheduleWindowInput,
  safeParseListSchedulesQuery,
  scheduleListStatusSchema,
  scheduleRecurrenceSchema,
  scheduleWindowKindSchema,
  scheduleWindowSchema,
} from "@/features/schedules/schemas";

const CONTRACT_RECURRENCES = ["ONCE", "DAILY", "WEEKLY", "EVERY_N_DAYS"] as const;
const UNDOCUMENTED_RECURRENCES = ["MONTHLY", "HOURLY", "YEARLY", "NEVER"] as const;
const CONTRACT_KINDS = ["CIP", "MAINTENANCE", "CHANGEOVER"] as const;
const UNDOCUMENTED_KINDS = ["CLEANING", "SERVICE", "WINDOW"] as const;
const CONTRACT_LIST_STATUSES = ["CANCELLED"] as const;
const UNDOCUMENTED_LIST_STATUSES = [
  "ACTIVE",
  "DRAFT",
  "SUBMITTED",
  "COMPLETED",
  "PENDING",
] as const;

describe("schedule recurrence and kind schemas", () => {
  it("locks documented ScheduleRecurrence values", () => {
    expect(scheduleRecurrenceSchema.options).toEqual([...CONTRACT_RECURRENCES]);
    expect([...SCHEDULE_RECURRENCES]).toEqual([...CONTRACT_RECURRENCES]);
  });

  it.each(UNDOCUMENTED_RECURRENCES)(
    "rejects undocumented recurrence %s",
    (recurrence) => {
      expect(scheduleRecurrenceSchema.safeParse(recurrence).success).toBe(false);
    },
  );

  it("locks documented window kinds", () => {
    expect(scheduleWindowKindSchema.options).toEqual([...CONTRACT_KINDS]);
    expect([...SCHEDULE_WINDOW_KINDS]).toEqual([...CONTRACT_KINDS]);
  });

  it.each(UNDOCUMENTED_KINDS)("rejects undocumented kind %s", (kind) => {
    expect(scheduleWindowKindSchema.safeParse(kind).success).toBe(false);
  });
});

describe("schedule list status schema", () => {
  it("locks the documented cancelled list filter", () => {
    expect(scheduleListStatusSchema.options).toEqual([
      ...CONTRACT_LIST_STATUSES,
    ]);
    expect([...SCHEDULE_LIST_STATUSES]).toEqual([...CONTRACT_LIST_STATUSES]);
  });

  it.each(UNDOCUMENTED_LIST_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(scheduleListStatusSchema.safeParse(status).success).toBe(false);
    },
  );
});

describe("scheduleWindowSchema", () => {
  it("parses a documented window payload", () => {
    expect(
      scheduleWindowSchema.parse({
        id: "win_1",
        startsAt: "2026-12-21T08:00:00.000Z",
        status: "SUBMITTED",
        durationMinutes: 60,
      }),
    ).toMatchObject({ id: "win_1", status: "SUBMITTED" });
  });

  it("rejects a window missing id or startsAt", () => {
    expect(scheduleWindowSchema.safeParse({ startsAt: "2026-12-21" }).success).toBe(
      false,
    );
  });
});

describe("createScheduleWindowInputSchema", () => {
  const valid = {
    organizationId: "org_1",
    startsAt: "2026-12-21T08:00:00.000Z",
    durationMinutes: 60,
  };

  it("accepts documented create fields", () => {
    expect(createScheduleWindowInputSchema.parse(valid)).toMatchObject(valid);
  });

  it("rejects duration outside 15–4320 minutes", () => {
    expect(
      safeParseCreateScheduleWindowInput({ ...valid, durationMinutes: 10 })
        .success,
    ).toBe(false);
    expect(
      safeParseCreateScheduleWindowInput({ ...valid, durationMinutes: 5000 })
        .success,
    ).toBe(false);
  });
});

describe("listSchedulesQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListSchedulesQuery({})).toEqual({
      organizationId: undefined,
      facilityId: undefined,
      productionLineId: undefined,
      status: undefined,
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts cancelled status and pagination", () => {
    expect(
      listSchedulesQuerySchema.parse({
        status: "cancelled",
        page: "2",
        limit: "50",
      }),
    ).toMatchObject({
      status: "CANCELLED",
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it.each(UNDOCUMENTED_LIST_STATUSES)(
    "rejects undocumented list status %s",
    (status) => {
      expect(safeParseListSchedulesQuery({ status }).success).toBe(false);
    },
  );

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListSchedulesQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListSchedulesQuery({ limit: 101 }).success).toBe(false);
  });
});
