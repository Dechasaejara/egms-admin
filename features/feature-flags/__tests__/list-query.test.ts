import { describe, expect, it } from "vitest";
import { parseFeatureFlagsListUrlQuery } from "@/features/feature-flags/list-query";

describe("feature flags list query", () => {
  it("defaults to page 1 and size 20", () => {
    expect(parseFeatureFlagsListUrlQuery()).toEqual({ page: 1, pageSize: 20 });
  });

  it("parses page and pageSize", () => {
    expect(parseFeatureFlagsListUrlQuery({ page: "5", pageSize: "100" })).toEqual({
      page: 5,
      pageSize: 100,
    });
  });

  it.each([["0"], ["-1"], ["x"]])("falls back to page 1 for page=%s", (page) => {
    expect(parseFeatureFlagsListUrlQuery({ page }).page).toBe(1);
  });

  it("falls back to 20 for unsupported page sizes", () => {
    expect(parseFeatureFlagsListUrlQuery({ pageSize: "33" }).pageSize).toBe(20);
  });

  it("exposes pagination only and ignores filters", () => {
    const query = parseFeatureFlagsListUrlQuery({
      page: "2",
      status: "ENABLED",
      q: "beta",
      key: "beta",
    });
    expect(Object.keys(query).sort()).toEqual(["page", "pageSize"]);
    expect(query.page).toBe(2);
  });
});
