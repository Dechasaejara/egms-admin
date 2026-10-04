import type { AnalyticsTrend } from "@/lib/api/types";

const SKIP = new Set([
  "success",
  "message",
  "correlationid",
  "generatedat",
  "asof",
  "timestamp",
  "from",
  "to",
  "window",
  "days",
]);

const PRIORITY = [
  "verification.count",
  "verification.invalid_rate",
  "compliance.open_alerts",
  "compliance.open_cases",
  "verification.volume",
  "verification.invalidrate",
  "stamp.activated.count",
];

function compactKey(key: string) {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function parsePoint(raw: unknown) {
  if (!isRecord(raw)) return null;
  const date = String(raw.date ?? raw.day ?? raw.snapshotDate ?? raw.period ?? "").trim();
  const value = asNumber(raw.value ?? raw.count ?? raw.total ?? raw.rate);
  if (!date || value === null) return null;
  return { date, value };
}

function parseTrend(raw: unknown, fallbackCode?: string): AnalyticsTrend | null {
  if (!isRecord(raw)) return null;
  const metricCode = String(
    raw.metricCode ?? raw.code ?? raw.key ?? raw.metric ?? fallbackCode ?? "",
  ).trim();
  const pointsRaw = raw.points ?? raw.series ?? raw.data ?? raw.values ?? raw.history;
  if (!Array.isArray(pointsRaw)) return null;
  const points = pointsRaw.flatMap((row) => {
    const point = parsePoint(row);
    return point ? [point] : [];
  });
  if (!metricCode || points.length === 0) return null;
  return { metricCode, points };
}

function unwrap(payload: unknown): unknown {
  if (!isRecord(payload)) return payload;
  if (isRecord(payload.data) && (payload.success === true || payload.success === false)) {
    return payload.data;
  }
  return payload;
}

export function normalizeTaxAnalytics(payload: unknown): AnalyticsTrend[] {
  const root = unwrap(payload);
  const seen = new Set<string>();
  const trends: AnalyticsTrend[] = [];

  function add(raw: unknown, fallbackCode?: string) {
    const trend = parseTrend(raw, fallbackCode);
    if (!trend) return;
    const key = compactKey(trend.metricCode);
    if (seen.has(key)) return;
    seen.add(key);
    trends.push(trend);
  }

  if (Array.isArray(root)) {
    root.forEach((row) => add(row));
    return sortTaxAnalytics(trends);
  }

  if (!isRecord(root)) return [];

  if (Array.isArray(root.trends)) {
    root.trends.forEach((row) => add(row));
  }
  if (Array.isArray(root.metrics)) {
    root.metrics.forEach((row) => add(row));
  }
  if (isRecord(root.metrics)) {
    for (const [key, value] of Object.entries(root.metrics)) {
      if (isRecord(value)) add({ metricCode: key, ...value }, key);
      else if (Array.isArray(value)) add({ metricCode: key, points: value }, key);
    }
  }

  for (const [key, value] of Object.entries(root)) {
    if (SKIP.has(compactKey(key))) continue;
    if (Array.isArray(value)) add({ metricCode: key, points: value }, key);
    else if (isRecord(value)) add({ metricCode: key, ...value }, key);
  }

  return sortTaxAnalytics(trends);
}

function sortTaxAnalytics(trends: AnalyticsTrend[]) {
  return [...trends].sort((a, b) => {
    const aIndex = PRIORITY.findIndex((code) => compactKey(code) === compactKey(a.metricCode));
    const bIndex = PRIORITY.findIndex((code) => compactKey(code) === compactKey(b.metricCode));
    const aRank = aIndex === -1 ? PRIORITY.length + 1 : aIndex;
    const bRank = bIndex === -1 ? PRIORITY.length + 1 : bIndex;
    return aRank - bRank || a.metricCode.localeCompare(b.metricCode);
  });
}

export function taxAnalyticsMetricKey(metricCode: string) {
  return `overview.taxMetrics.${metricCode.replace(/\./g, "_")}`;
}
