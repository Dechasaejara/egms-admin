import { describe, expect, it } from "vitest";
import {
  normalizeScanVolume,
  normalizeVerificationAnalytics,
  parseAnalyticsDays,
} from "@/features/verification/verification-analytics-normalize";

describe("normalizeVerificationAnalytics", () => {
  it("reads wave-9 style summary fields and map points", () => {
    const data = normalizeVerificationAnalytics({
      days: 7,
      totalScans: 120,
      uniqueUids: 40,
      suspiciousCount: 3,
      citizenReportCount: 2,
      channels: { WEB: 70, CITIZEN_MOBILE: 50 },
      recentScans: [
        {
          latitude: 9.01,
          longitude: 38.75,
          channel: "WEB",
          result: "AUTHENTIC",
          scannedAt: "2026-11-28T08:00:00.000Z",
        },
      ],
    });
    expect(data.totalScans).toBe(120);
    expect(data.uniqueUids).toBe(40);
    expect(data.suspiciousCount).toBe(3);
    expect(data.citizenReportCount).toBe(2);
    expect(data.channels).toEqual([
      { channel: "WEB", count: 70 },
      { channel: "CITIZEN_MOBILE", count: 50 },
    ]);
    expect(data.recentPoints).toHaveLength(1);
    expect(data.recentPoints[0]?.id).toBeTruthy();
  });

  it("accepts alias field names used by older clients", () => {
    const data = normalizeVerificationAnalytics({
      scanCount: 10,
      uniqueUidCount: 4,
      reportCount: 1,
      counterfeitSuspectedCount: 2,
      byChannel: [{ channel: "FIELD", count: 10 }],
      recentLocations: [{ lat: 8.9, lng: 38.7, channel: "FIELD" }],
    });
    expect(data.totalScans).toBe(10);
    expect(data.uniqueUids).toBe(4);
    expect(data.citizenReportCount).toBe(1);
    expect(data.suspiciousCount).toBe(2);
    expect(data.channels[0]?.channel).toBe("FIELD");
    expect(data.recentPoints[0]?.latitude).toBe(8.9);
    expect(data.recentPoints[0]?.id).toBeTruthy();
  });
});

describe("normalizeScanVolume", () => {
  it("normalizes daily buckets", () => {
    const data = normalizeScanVolume(
      {
        days: 7,
        daily: [
          { date: "2026-11-27", count: 12 },
          { date: "2026-11-28", count: 18 },
        ],
        byChannel: { WEB: 20 },
        byResult: [{ result: "AUTHENTIC", count: 25 }],
      },
      { days: 7 },
    );
    expect(data.mode).toBe("daily");
    expect(data.buckets).toHaveLength(2);
    expect(data.byChannel[0]).toEqual({ channel: "WEB", count: 20 });
    expect(data.byResult[0]).toEqual({ result: "AUTHENTIC", count: 25 });
  });
});

describe("parseAnalyticsDays", () => {
  it("clamps to 1–90", () => {
    expect(parseAnalyticsDays(undefined)).toBe(7);
    expect(parseAnalyticsDays("0")).toBe(1);
    expect(parseAnalyticsDays("120")).toBe(90);
    expect(parseAnalyticsDays("30")).toBe(30);
  });
});
