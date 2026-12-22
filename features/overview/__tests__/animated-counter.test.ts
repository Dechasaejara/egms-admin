import { describe, expect, it } from "vitest";
import {
  easeOutCubic,
  formatCounterValue,
  shouldSkipCounterAnimation,
} from "@/features/overview/AnimatedCounter";

describe("formatCounterValue", () => {
  it("formats finite numbers with locale grouping", () => {
    expect(formatCounterValue(149800000, "en")).toBe("149,800,000");
    expect(formatCounterValue(12.6, "en")).toBe("13");
  });

  it("returns an em dash for non-finite values", () => {
    expect(formatCounterValue(Number.NaN, "en")).toBe("—");
    expect(formatCounterValue(Number.POSITIVE_INFINITY, "en")).toBe("—");
  });
});

describe("easeOutCubic", () => {
  it("starts at 0 and ends at 1", () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
  });

  it("clamps out-of-range progress", () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(2)).toBe(1);
  });

  it("eases out (progress ahead of linear mid-point)", () => {
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});

describe("shouldSkipCounterAnimation", () => {
  it("skips on SSR and reduced motion", () => {
    expect(shouldSkipCounterAnimation({ ssr: true })).toBe(true);
    expect(shouldSkipCounterAnimation({ reducedMotion: true })).toBe(true);
    expect(shouldSkipCounterAnimation({ ssr: false, reducedMotion: false })).toBe(
      false,
    );
  });
});
