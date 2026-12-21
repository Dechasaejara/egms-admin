import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  parseListPagination,
} from "@/lib/list-pagination";

/** Pagination defaults from egms-docs/01-conventions.md */
const CONTRACT_DEFAULT_LIMIT = 20;
const CONTRACT_MAX_LIMIT = 100;

describe("list pagination contract", () => {
  it("defaults page size to the documented limit", () => {
    expect(DEFAULT_PAGE_SIZE).toBe(CONTRACT_DEFAULT_LIMIT);
    expect(parseListPagination({}).pageSize).toBe(CONTRACT_DEFAULT_LIMIT);
  });

  it("offers the documented default in the rows-per-page options", () => {
    expect(PAGE_SIZE_OPTIONS).toContain(CONTRACT_DEFAULT_LIMIT);
    expect(Math.max(...PAGE_SIZE_OPTIONS)).toBe(CONTRACT_MAX_LIMIT);
  });

  it("keeps documented page-size choices and rejects undocumented sizes", () => {
    expect(parseListPagination({ pageSize: "10" }).pageSize).toBe(10);
    expect(parseListPagination({ pageSize: "20" }).pageSize).toBe(20);
    expect(parseListPagination({ pageSize: "50" }).pageSize).toBe(50);
    expect(parseListPagination({ pageSize: "100" }).pageSize).toBe(100);
    expect(parseListPagination({ pageSize: "25" }).pageSize).toBe(
      CONTRACT_DEFAULT_LIMIT,
    );
    expect(parseListPagination({ pageSize: "15" }).pageSize).toBe(
      CONTRACT_DEFAULT_LIMIT,
    );
  });
});
