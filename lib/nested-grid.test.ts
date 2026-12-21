import { describe, expect, it } from "vitest";
import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";

describe("SERVER_LIST_GRID_FEATURES", () => {
  it("disables every client-side search, filter and sort control", () => {
    expect(SERVER_LIST_GRID_FEATURES.search).toBe(false);
    expect(SERVER_LIST_GRID_FEATURES.filters).toBe(false);
    expect(SERVER_LIST_GRID_FEATURES.sorting).toBe(false);
  });
});
