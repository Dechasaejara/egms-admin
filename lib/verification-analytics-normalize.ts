/**
 * Normalize gateway payloads for `/admin/verification-analytics` and
 * `/analytics/scans` (wave 9 §3 / UI: totals, unique UIDs, suspicious,
 * citizen reports, channels, map points, daily volume).
 */

export type VerificationScanPoint = {
  /** Stable row/map key (API id or derived). */
  id: string;
  scannedAt?: string;
  channel?: string;
  result?: string;
  latitude?: number;
  longitude?: number;
  deviceId?: string;
  identifier?: string;
};

export type NormalizedVerificationAnalytics = {
  days: number;
  totalScans: number;
  uniqueUids: number;
  suspiciousCount: number;
  citizenReportCount: number;
  channels: { channel: string; count: number }[];
  recentPoints: VerificationScanPoint[];
};

export type NormalizedScanVolume = {
  mode: "daily" | "hourly";
  day?: string;
  days?: number;
  buckets: { key: string; count: number }[];
  byChannel: { channel: string; count: number }[];
  byResult: { result: string; count: number }[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
}

function pickNumber(raw: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const n = asNumber(raw[key]);
    if (n !== undefined) return n;
  }
  return 0;
}

function pickString(raw: Record<string, unknown>, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = raw[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function unwrap(payload: unknown): Record<string, unknown> {
  if (!isRecord(payload)) return {};
  if (isRecord(payload.data) && ("success" in payload || "channels" in payload.data || "daily" in payload.data)) {
    return payload.data;
  }
  return payload;
}

function labeledCountRows(
  raw: unknown,
  labelKeys: string[],
): { label: string; count: number }[] {
  if (Array.isArray(raw)) {
    return raw.flatMap((row) => {
      if (!isRecord(row)) return [];
      const label = pickString(row, labelKeys);
      const count = asNumber(row.count ?? row.value ?? row.total ?? row.scans);
      if (!label || count === undefined) return [];
      return [{ label, count }];
    });
  }
  if (!isRecord(raw)) return [];
  return Object.entries(raw).flatMap(([label, value]) => {
    const count = asNumber(value);
    if (count === undefined) return [];
    return [{ label, count }];
  });
}

function channelRows(raw: unknown): { channel: string; count: number }[] {
  return labeledCountRows(raw, ["channel", "name", "code", "key"]).map((row) => ({
    channel: row.label,
    count: row.count,
  }));
}

function toBase64Url(value: string) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(value, "utf8").toString("base64url");
  }
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/** Stable id for grid links / Leaflet markers when the gateway omits one. */
export function ensureScanPointId(
  point: Omit<VerificationScanPoint, "id"> & { id?: string },
  index: number,
): string {
  const existing = point.id?.trim();
  if (existing) return existing;
  return `s_${toBase64Url(
    [
      point.scannedAt ?? "",
      point.latitude ?? "",
      point.longitude ?? "",
      point.channel ?? "",
      point.identifier ?? "",
      String(index),
    ].join("|"),
  )}`;
}

export function findScanPoint(
  points: VerificationScanPoint[],
  scanId: string,
): VerificationScanPoint | null {
  const decoded = decodeURIComponent(scanId);
  return points.find((point) => point.id === decoded || point.id === scanId) ?? null;
}

function parsePoint(
  raw: unknown,
  index: number,
): VerificationScanPoint | null {
  if (!isRecord(raw)) return null;
  const latitude = asNumber(
    raw.latitude ?? raw.lat ?? (isRecord(raw.location) ? raw.location.latitude : undefined),
  );
  const longitude = asNumber(
    raw.longitude ??
      raw.lng ??
      raw.lon ??
      (isRecord(raw.location) ? raw.location.longitude : undefined),
  );
  const partial = {
    id: pickString(raw, ["id", "requestId", "verificationRequestId"]),
    scannedAt: pickString(raw, ["scannedAt", "createdAt", "timestamp", "at"]),
    channel: pickString(raw, ["channel"]),
    result: pickString(raw, ["result", "outcome", "status"]),
    latitude,
    longitude,
    deviceId: pickString(raw, ["deviceId", "device"]),
    identifier: pickString(raw, ["identifier", "uid", "stampUid", "normalizedUid"]),
  };
  return {
    ...partial,
    id: ensureScanPointId(partial, index),
  };
}

function recentPoints(raw: Record<string, unknown>): VerificationScanPoint[] {
  const list =
    raw.recentScans ??
    raw.recentLocations ??
    raw.scanLocations ??
    raw.mapPoints ??
    raw.locations ??
    raw.points ??
    raw.recentScanLocations;
  if (!Array.isArray(list)) return [];
  return list.flatMap((row, index) => {
    const point = parsePoint(row, index);
    return point ? [point] : [];
  });
}

export function normalizeVerificationAnalytics(
  payload: unknown,
  daysFallback = 7,
): NormalizedVerificationAnalytics {
  const raw = unwrap(payload);
  const nested = isRecord(raw.summary) ? raw.summary : raw;
  const days = pickNumber(raw, ["days", "windowDays", "periodDays"]) || daysFallback;

  const channels = channelRows(
    raw.channels ?? raw.scansByChannel ?? raw.byChannel ?? nested.channels,
  );

  return {
    days,
    totalScans: pickNumber(nested, [
      "totalScans",
      "scanCount",
      "scans",
      "total",
      "count",
    ]),
    uniqueUids: pickNumber(nested, [
      "uniqueUids",
      "uniqueUidCount",
      "uniqueUIDs",
      "distinctUids",
      "uidCount",
    ]),
    suspiciousCount: pickNumber(nested, [
      "suspiciousCount",
      "suspiciousScanCount",
      "counterfeitSuspectedCount",
      "anomalyCount",
    ]),
    citizenReportCount: pickNumber(nested, [
      "citizenReportCount",
      "reportCount",
      "suspiciousReportCount",
      "reports",
    ]),
    channels: channels.sort((a, b) => b.count - a.count),
    recentPoints: recentPoints(raw),
  };
}

function bucketRows(raw: unknown, keyFields: string[]): { key: string; count: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => {
    if (!isRecord(row)) return [];
    const key = pickString(row, keyFields);
    const count = asNumber(row.count ?? row.value ?? row.total ?? row.scans);
    if (!key || count === undefined) return [];
    return [{ key, count }];
  });
}

export function normalizeScanVolume(
  payload: unknown,
  query: { days?: number; day?: string } = {},
): NormalizedScanVolume {
  const raw = unwrap(payload);
  const daily =
    raw.daily ?? raw.days ?? raw.buckets ?? raw.series ?? raw.points ?? raw.volume;
  const hourly = raw.hourly ?? raw.hours ?? raw.byHour;

  const dailyBuckets = bucketRows(daily, ["date", "day", "key", "period", "label"]);
  const hourlyBuckets = bucketRows(hourly, ["hour", "at", "key", "label", "date"]);

  const mode: "daily" | "hourly" =
    query.day || (hourlyBuckets.length > 0 && dailyBuckets.length === 0)
      ? "hourly"
      : "daily";

  return {
    mode,
    day: typeof raw.day === "string" ? raw.day : query.day,
    days: asNumber(raw.days) ?? query.days,
    buckets: mode === "hourly" ? hourlyBuckets : dailyBuckets,
    byChannel: channelRows(raw.byChannel ?? raw.channels ?? raw.scansByChannel),
    byResult: labeledCountRows(raw.byResult ?? raw.results ?? raw.scansByResult, [
      "result",
      "outcome",
      "status",
      "name",
      "key",
    ]).map((row) => ({ result: row.label, count: row.count })),
  };
}

export function parseAnalyticsDays(raw: string | undefined, fallback = 7): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(90, Math.max(1, Math.trunc(n)));
}
