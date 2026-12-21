import { describe, expect, it } from "vitest";
import { scheduleStatusFacetOptions } from "@/features/schedules/list-query";
import { safeParseListSchedulesQuery } from "@/features/schedules/schemas";

describe("scheduleStatusFacetOptions", () => {
  it("offers only the documented CANCELLED list status", () => {
    expect(scheduleStatusFacetOptions("en").map((option) => option.value)).toEqual([
      "CANCELLED",
    ]);
  });

  it("only offers values the list query accepts", () => {
    for (const option of scheduleStatusFacetOptions("en")) {
      expect(safeParseListSchedulesQuery({ status: option.value }).success).toBe(true);
    }
  });

  it.each(["SUBMITTED", "ACTIVE", "UPCOMING"])("rejects undocumented status %s", (status) => {
    expect(safeParseListSchedulesQuery({ status }).success).toBe(false);
  });
});
