import { describe, expect, it } from "vitest";
import {
  broadcastStatusFacetOptions,
  parseBroadcastStatus,
  parseBroadcastsListUrlQuery,
} from "@/features/broadcasts/list-query";

const CONTRACT_BROADCAST_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "ENDED",
  "CANCELLED",
] as const;

const UNDOCUMENTED_BROADCAST_STATUSES = [
  "PENDING",
  "PUBLISHED",
  "EXPIRED",
  "CANCELED",
  "ARCHIVED",
] as const;

describe("broadcasts list query", () => {
  it.each(CONTRACT_BROADCAST_STATUSES)("accepts documented status %s", (status) => {
    expect(parseBroadcastStatus(status)).toBe(status);
    expect(parseBroadcastStatus(status.toLowerCase())).toBe(status);
    expect(parseBroadcastStatus(`  ${status}  `)).toBe(status);
    expect(parseBroadcastsListUrlQuery({ status }).status).toBe(status);
  });

  it.each(UNDOCUMENTED_BROADCAST_STATUSES)(
    "rejects undocumented status %s",
    (status) => {
      expect(parseBroadcastStatus(status)).toBeUndefined();
      expect(parseBroadcastsListUrlQuery({ status }).status).toBeUndefined();
    },
  );

  it("strips invalid or empty status but keeps pagination", () => {
    expect(
      parseBroadcastsListUrlQuery({ status: "BOGUS", page: "3", pageSize: "50" }),
    ).toEqual({ status: undefined, page: 3, pageSize: 50 });
    expect(parseBroadcastStatus("")).toBeUndefined();
    expect(parseBroadcastStatus("   ")).toBeUndefined();
    expect(parseBroadcastStatus(null)).toBeUndefined();
    expect(parseBroadcastStatus(undefined)).toBeUndefined();
  });

  it("uses the first value of repeated status params", () => {
    expect(parseBroadcastsListUrlQuery({ status: ["ACTIVE", "DRAFT"] }).status).toBe(
      "ACTIVE",
    );
  });

  it("defaults to page 1 and page size 20", () => {
    expect(parseBroadcastsListUrlQuery()).toEqual({
      status: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it.each([["0"], ["-2"], ["abc"], [""]])("falls back to page 1 for page=%s", (page) => {
    expect(parseBroadcastsListUrlQuery({ page }).page).toBe(1);
  });

  it.each([10, 20, 50, 100])("accepts page size %i", (size) => {
    expect(parseBroadcastsListUrlQuery({ pageSize: String(size) }).pageSize).toBe(size);
  });

  it("falls back to 20 for unsupported page sizes", () => {
    expect(parseBroadcastsListUrlQuery({ pageSize: "7" }).pageSize).toBe(20);
    expect(parseBroadcastsListUrlQuery({ pageSize: "500" }).pageSize).toBe(20);
  });
});

describe("broadcastStatusFacetOptions", () => {
  it("offers exactly the documented statuses", () => {
    expect(broadcastStatusFacetOptions("en").map((option) => option.value)).toEqual([
      ...CONTRACT_BROADCAST_STATUSES,
    ]);
  });

  it("does not offer undocumented statuses", () => {
    const values = broadcastStatusFacetOptions("en").map((option) => option.value);
    for (const status of UNDOCUMENTED_BROADCAST_STATUSES) {
      expect(values).not.toContain(status);
    }
  });

  it("labels every option", () => {
    for (const option of broadcastStatusFacetOptions("en")) {
      expect(option.label.length).toBeGreaterThan(0);
    }
  });
});
