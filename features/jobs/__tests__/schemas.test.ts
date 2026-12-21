import { describe, expect, it } from "vitest";
import {
  JOB_SCHEDULE_TIMEZONE_DEFAULT,
  jobScheduleSchema,
  listJobsQuerySchema,
  parseListJobsQuery,
  safeParseJobSchedule,
  safeParseListJobsQuery,
  safeParseUpsertJobScheduleInput,
  upsertJobScheduleInputSchema,
} from "@/features/jobs/schemas";

describe("jobScheduleSchema", () => {
  it("parses a documented job schedule payload", () => {
    expect(
      jobScheduleSchema.parse({
        jobCode: "LICENSE_EXPIRY",
        cron: "0 2 * * *",
        timezone: "Africa/Addis_Ababa",
        enabled: true,
      }),
    ).toMatchObject({
      jobCode: "LICENSE_EXPIRY",
      cron: "0 2 * * *",
    });
  });

  it("rejects a payload missing jobCode or cron", () => {
    expect(safeParseJobSchedule({ cron: "0 2 * * *" }).success).toBe(false);
    expect(safeParseJobSchedule({ jobCode: "LICENSE_EXPIRY" }).success).toBe(
      false,
    );
  });
});

describe("upsertJobScheduleInputSchema", () => {
  it("accepts documented upsert fields", () => {
    expect(
      upsertJobScheduleInputSchema.parse({
        jobCode: "LICENSE_EXPIRY",
        cron: "0 2 * * *",
        timezone: JOB_SCHEDULE_TIMEZONE_DEFAULT,
        enabled: true,
      }),
    ).toMatchObject({
      jobCode: "LICENSE_EXPIRY",
      timezone: "Africa/Addis_Ababa",
    });
  });

  it("rejects upsert input missing jobCode or cron", () => {
    expect(safeParseUpsertJobScheduleInput({ cron: "0 2 * * *" }).success).toBe(
      false,
    );
    expect(
      safeParseUpsertJobScheduleInput({ jobCode: "LICENSE_EXPIRY" }).success,
    ).toBe(false);
  });
});

describe("listJobsQuerySchema", () => {
  it("defaults page to 1 and limit/pageSize to 20", () => {
    expect(parseListJobsQuery({})).toEqual({
      page: 1,
      limit: 20,
      pageSize: 20,
    });
  });

  it("accepts page and limit and mirrors limit onto pageSize", () => {
    expect(listJobsQuerySchema.parse({ page: "2", limit: "50" })).toEqual({
      page: 2,
      limit: 50,
      pageSize: 50,
    });
  });

  it("rejects page below 1 and limit above 100", () => {
    expect(safeParseListJobsQuery({ page: 0 }).success).toBe(false);
    expect(safeParseListJobsQuery({ limit: 101 }).success).toBe(false);
  });
});
