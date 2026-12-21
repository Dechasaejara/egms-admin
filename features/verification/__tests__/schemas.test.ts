import { describe, expect, it } from "vitest";
import {
  parseNormalizedScanVolume,
  parseNormalizedVerificationAnalytics,
  parseScanAnalyticsVolumeQuery,
  parseVerificationAnalyticsQuery,
  parseVerificationAnalyticsUrlQuery,
  parseVerificationScanDetailQuery,
  safeParseNormalizedScanVolume,
  safeParseNormalizedVerificationAnalytics,
  safeParseScanAnalyticsVolumePayload,
  safeParseScanAnalyticsVolumeQuery,
  safeParseVerificationAnalyticsPayload,
  safeParseVerificationAnalyticsQuery,
  safeParseVerificationScanDetailQuery,
  safeParseVerificationScanPoint,
  SCAN_VOLUME_MODES,
  scanVolumeModeSchema,
  VERIFICATION_ANALYTICS_DAY_OPTIONS,
  VERIFICATION_ANALYTICS_DAYS_DEFAULT,
  VERIFICATION_ANALYTICS_DAYS_MAX,
  VERIFICATION_ANALYTICS_DAYS_MIN,
  VERIFICATION_ANALYTICS_PAYLOAD_ALIASES,
  VERIFICATION_ANALYTICS_PERMISSION,
  VERIFICATION_ANALYTICS_SUMMARY_FIELDS,
  VERIFICATION_RISK_REDIRECT,
  VERIFICATION_SCAN_POINT_FIELDS,
} from "@/features/verification/schemas";

const UNDOCUMENTED_ANALYTICS_QUERY_KEYS = [
  "page",
  "limit",
  "pageSize",
  "search",
  "status",
  "offset",
  "organizationId",
  "day",
  "channel",
] as const;

const UNDOCUMENTED_SCAN_VOLUME_QUERY_KEYS = [
  "page",
  "limit",
  "pageSize",
  "search",
  "status",
  "offset",
  "channel",
  "result",
] as const;

const UNDOCUMENTED_SCAN_VOLUME_MODES = [
  "weekly",
  "monthly",
  "raw",
  "DAILY",
  "HOURLY",
] as const;

const documentedAnalyticsPayload = {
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
};

const documentedAliasPayload = {
  scanCount: 10,
  uniqueUidCount: 4,
  reportCount: 1,
  counterfeitSuspectedCount: 2,
  byChannel: [{ channel: "FIELD", count: 10 }],
  recentLocations: [{ lat: 8.9, lng: 38.7, channel: "FIELD" }],
};

const documentedScanPoint = {
  id: "scan_1",
  scannedAt: "2026-11-28T08:00:00.000Z",
  channel: "WEB",
  result: "AUTHENTIC",
  latitude: 9.01,
  longitude: 38.75,
  deviceId: "device_1",
  identifier: "UID-1",
};

const documentedNormalizedAnalytics = {
  days: 7,
  totalScans: 120,
  uniqueUids: 40,
  suspiciousCount: 3,
  citizenReportCount: 2,
  channels: [
    { channel: "WEB", count: 70 },
    { channel: "CITIZEN_MOBILE", count: 50 },
  ],
  recentPoints: [documentedScanPoint],
};

const documentedNormalizedVolume = {
  mode: "daily" as const,
  days: 7,
  buckets: [
    { key: "2026-11-27", count: 12 },
    { key: "2026-11-28", count: 18 },
  ],
  byChannel: [{ channel: "WEB", count: 20 }],
  byResult: [{ result: "AUTHENTIC", count: 25 }],
};

describe("verification analytics contract constants", () => {
  it("locks documented GET /admin/verification-analytics summary fields", () => {
    expect([...VERIFICATION_ANALYTICS_SUMMARY_FIELDS]).toEqual([
      "days",
      "totalScans",
      "uniqueUids",
      "suspiciousCount",
      "citizenReportCount",
      "channels",
      "recentPoints",
    ]);
  });

  it("locks documented payload aliases used by normalizeVerificationAnalytics", () => {
    expect([...VERIFICATION_ANALYTICS_PAYLOAD_ALIASES]).toEqual([
      "scanCount",
      "uniqueUidCount",
      "reportCount",
      "counterfeitSuspectedCount",
      "byChannel",
      "recentScans",
      "recentLocations",
    ]);
  });

  it("locks scan point fields from VerificationScanPoint", () => {
    expect([...VERIFICATION_SCAN_POINT_FIELDS]).toEqual([
      "id",
      "scannedAt",
      "channel",
      "result",
      "latitude",
      "longitude",
      "deviceId",
      "identifier",
    ]);
  });

  it("locks the analytics permission, day window, and risk redirect", () => {
    expect(VERIFICATION_ANALYTICS_PERMISSION).toBe("verification:analytics");
    expect(VERIFICATION_ANALYTICS_DAYS_DEFAULT).toBe(7);
    expect(VERIFICATION_ANALYTICS_DAYS_MIN).toBe(1);
    expect(VERIFICATION_ANALYTICS_DAYS_MAX).toBe(90);
    expect([...VERIFICATION_ANALYTICS_DAY_OPTIONS]).toEqual([7, 30, 90]);
    expect(VERIFICATION_RISK_REDIRECT).toBe(
      "/compliance-rules?category=VERIFICATION",
    );
  });
});

describe("scanVolumeModeSchema", () => {
  it("locks documented scan volume modes", () => {
    expect(scanVolumeModeSchema.options).toEqual([...SCAN_VOLUME_MODES]);
    expect([...SCAN_VOLUME_MODES]).toEqual(["daily", "hourly"]);
  });

  it.each(SCAN_VOLUME_MODES)("accepts documented mode %s", (mode) => {
    expect(scanVolumeModeSchema.parse(mode)).toBe(mode);
  });

  it.each(UNDOCUMENTED_SCAN_VOLUME_MODES)(
    "rejects undocumented mode %s",
    (mode) => {
      expect(scanVolumeModeSchema.safeParse(mode).success).toBe(false);
    },
  );
});

describe("verificationAnalyticsPayloadSchema", () => {
  it("parses a documented GET /admin/verification-analytics payload", () => {
    expect(
      safeParseVerificationAnalyticsPayload(documentedAnalyticsPayload).success,
    ).toBe(true);
  });

  it("parses alias field names used by older clients", () => {
    expect(
      safeParseVerificationAnalyticsPayload(documentedAliasPayload).success,
    ).toBe(true);
  });
});

describe("scanAnalyticsVolumePayloadSchema", () => {
  it("parses a documented GET /analytics/scans payload", () => {
    expect(
      safeParseScanAnalyticsVolumePayload({
        days: 7,
        daily: [
          { date: "2026-11-27", count: 12 },
          { date: "2026-11-28", count: 18 },
        ],
        byChannel: { WEB: 20 },
        byResult: [{ result: "AUTHENTIC", count: 25 }],
      }).success,
    ).toBe(true);
  });
});

describe("verificationScanPointSchema", () => {
  it("parses a documented scan point", () => {
    expect(safeParseVerificationScanPoint(documentedScanPoint).success).toBe(
      true,
    );
  });

  it("rejects a scan point missing id", () => {
    expect(
      safeParseVerificationScanPoint({
        channel: "WEB",
        result: "AUTHENTIC",
      }).success,
    ).toBe(false);
  });
});

describe("normalizedVerificationAnalyticsSchema", () => {
  it("parses the normalized analytics model used by the list page", () => {
    expect(
      parseNormalizedVerificationAnalytics(documentedNormalizedAnalytics),
    ).toMatchObject(documentedNormalizedAnalytics);
  });

  it("rejects a normalized payload missing totalScans", () => {
    const rest = {
      days: documentedNormalizedAnalytics.days,
      uniqueUids: documentedNormalizedAnalytics.uniqueUids,
      suspiciousCount: documentedNormalizedAnalytics.suspiciousCount,
      citizenReportCount: documentedNormalizedAnalytics.citizenReportCount,
      channels: documentedNormalizedAnalytics.channels,
      recentPoints: documentedNormalizedAnalytics.recentPoints,
    };
    expect(safeParseNormalizedVerificationAnalytics(rest).success).toBe(false);
  });
});

describe("normalizedScanVolumeSchema", () => {
  it("parses the normalized daily volume model", () => {
    expect(parseNormalizedScanVolume(documentedNormalizedVolume)).toMatchObject(
      documentedNormalizedVolume,
    );
  });

  it("rejects undocumented volume mode weekly", () => {
    expect(
      safeParseNormalizedScanVolume({
        ...documentedNormalizedVolume,
        mode: "weekly",
      }).success,
    ).toBe(false);
  });
});

describe("verificationAnalyticsQuerySchema", () => {
  it("defaults days to 7 for GET /admin/verification-analytics", () => {
    expect(parseVerificationAnalyticsQuery({})).toEqual({ days: 7 });
  });

  it("clamps days to 1–90 like parseAnalyticsDays", () => {
    expect(parseVerificationAnalyticsQuery({ days: "0" })).toEqual({ days: 1 });
    expect(parseVerificationAnalyticsQuery({ days: "120" })).toEqual({
      days: 90,
    });
    expect(parseVerificationAnalyticsQuery({ days: "30" })).toEqual({
      days: 30,
    });
  });

  it.each(VERIFICATION_ANALYTICS_DAY_OPTIONS)(
    "accepts documented day window %s",
    (days) => {
      expect(parseVerificationAnalyticsQuery({ days })).toEqual({ days });
    },
  );

  it.each(UNDOCUMENTED_ANALYTICS_QUERY_KEYS)(
    "rejects undocumented analytics query %s because GET /admin/verification-analytics only sends days",
    (key) => {
      expect(
        safeParseVerificationAnalyticsQuery({ [key]: key === "page" ? 1 : "x" })
          .success,
      ).toBe(false);
    },
  );
});

describe("scanAnalyticsVolumeQuerySchema", () => {
  it("defaults days to 7 when day is omitted", () => {
    expect(parseScanAnalyticsVolumeQuery({})).toEqual({
      days: 7,
      day: undefined,
      organizationId: undefined,
    });
  });

  it("forwards documented day and organizationId and drops days when day is set", () => {
    expect(
      parseScanAnalyticsVolumeQuery({
        days: 30,
        day: "2026-11-28",
        organizationId: "org_1",
      }),
    ).toEqual({
      days: undefined,
      day: "2026-11-28",
      organizationId: "org_1",
    });
  });

  it.each(UNDOCUMENTED_SCAN_VOLUME_QUERY_KEYS)(
    "rejects undocumented scan volume query %s",
    (key) => {
      expect(
        safeParseScanAnalyticsVolumeQuery({ [key]: key === "page" ? 1 : "x" })
          .success,
      ).toBe(false);
    },
  );
});

describe("verificationScanDetailQuerySchema", () => {
  it("requires scanId and defaults days to 7", () => {
    expect(parseVerificationScanDetailQuery({ scanId: "scan_1" })).toEqual({
      scanId: "scan_1",
      days: 7,
    });
  });

  it("rejects a detail query missing scanId", () => {
    expect(safeParseVerificationScanDetailQuery({ days: 7 }).success).toBe(
      false,
    );
  });
});

describe("parseVerificationAnalyticsUrlQuery", () => {
  it("reads days from the list URL and ignores unrelated keys by only forwarding days", () => {
    expect(
      parseVerificationAnalyticsUrlQuery({ days: "30", page: "2" }),
    ).toEqual({ days: 30 });
  });
});
