import { describe, expect, it } from "vitest";
import {
  findScanPoint,
  normalizeScanVolume,
  normalizeVerificationAnalytics,
  parseAnalyticsDays,
} from "@/features/verification/verification-analytics-normalize";
import {
  parseNormalizedScanVolume,
  parseNormalizedVerificationAnalytics,
  parseVerificationScanPoint,
} from "@/features/verification/schemas";

describe("normalizeVerificationAnalytics contract", () => {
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
    expect(parseNormalizedVerificationAnalytics(data)).toMatchObject({
      totalScans: 120,
      uniqueUids: 40,
      suspiciousCount: 3,
      citizenReportCount: 2,
      channels: [
        { channel: "WEB", count: 70 },
        { channel: "CITIZEN_MOBILE", count: 50 },
      ],
    });
    expect(data.recentPoints).toHaveLength(1);
    expect(parseVerificationScanPoint(data.recentPoints[0]).id).toBeTruthy();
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
    expect(parseNormalizedVerificationAnalytics(data)).toMatchObject({
      totalScans: 10,
      uniqueUids: 4,
      citizenReportCount: 1,
      suspiciousCount: 2,
    });
    expect(data.channels[0]?.channel).toBe("FIELD");
    expect(data.recentPoints[0]?.latitude).toBe(8.9);
    expect(data.recentPoints[0]?.id).toBeTruthy();
  });
});

describe("normalizeScanVolume contract", () => {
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
    expect(parseNormalizedScanVolume(data)).toMatchObject({
      mode: "daily",
      byChannel: [{ channel: "WEB", count: 20 }],
      byResult: [{ result: "AUTHENTIC", count: 25 }],
    });
    expect(data.buckets).toHaveLength(2);
  });

  it("uses hourly mode when a day query is present", () => {
    const data = normalizeScanVolume(
      {
        day: "2026-11-28",
        hourly: [{ hour: "08", count: 4 }],
      },
      { day: "2026-11-28" },
    );
    expect(parseNormalizedScanVolume(data).mode).toBe("hourly");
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

describe("findScanPoint", () => {
  it("resolves a scan from the analytics window by id", () => {
    const data = normalizeVerificationAnalytics({
      recentScans: [
        {
          id: "scan_1",
          latitude: 9.01,
          longitude: 38.75,
          channel: "WEB",
        },
      ],
    });
    expect(findScanPoint(data.recentPoints, "scan_1")?.id).toBe("scan_1");
    expect(findScanPoint(data.recentPoints, "missing")).toBeNull();
  });
});
