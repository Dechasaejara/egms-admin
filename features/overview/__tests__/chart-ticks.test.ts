import { describe, expect, it } from "vitest";
import {
  evenlySpacedTickIndices,
  evenlySpacedTicks,
} from "@/features/overview/chart-ticks";

describe("evenlySpacedTickIndices", () => {
  it("returns all indices when length fits maxTicks", () => {
    expect(evenlySpacedTickIndices(5, 7)).toEqual([0, 1, 2, 3, 4]);
  });

  it("returns evenly spaced non-overlapping indices for long series", () => {
    const indices = evenlySpacedTickIndices(30, 7);
    expect(indices).toHaveLength(7);
    expect(indices[0]).toBe(0);
    expect(indices.at(-1)).toBe(29);
    for (let i = 1; i < indices.length; i += 1) {
      expect(indices[i]!).toBeGreaterThan(indices[i - 1]!);
    }
  });

  it("never produces adjacent duplicates", () => {
    expect(new Set(evenlySpacedTickIndices(20, 8)).size).toBe(
      evenlySpacedTickIndices(20, 8).length,
    );
  });
});

describe("evenlySpacedTicks", () => {
  it("maps indices back to values", () => {
    const dates = Array.from({ length: 10 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
    expect(evenlySpacedTicks(dates, 4)).toEqual([
      "2026-11-01",
      "2026-11-04",
      "2026-11-07",
      "2026-11-10",
    ]);
  });
});
