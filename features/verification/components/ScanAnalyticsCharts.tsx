"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "@/features/overview/DashboardCharts";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { NormalizedScanVolume } from "@/features/verification/verification-analytics-normalize";

function ChartTooltip({
  locale,
  active,
  payload,
  label,
}: {
  locale: Locale;
  active?: boolean;
  payload?: Array<{ value?: number | string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="dashboard-tooltip">
      <p>{label}</p>
      <p>{formatQty(Number(payload[0]?.value), locale)}</p>
    </div>
  );
}

export function ScanChannelChart({
  locale,
  rows,
}: {
  locale: Locale;
  rows: { channel: string; count: number }[];
}) {
  if (!rows.length) {
    return <p className="text-sm text-ink-soft">{t(locale, "verification.emptyChannels")}</p>;
  }
  return (
    <div className="mt-2 h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="channel" tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} width={48} />
          <Tooltip content={<ChartTooltip locale={locale} />} />
          <Bar dataKey="count" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScanVolumeChart({
  locale,
  volume,
}: {
  locale: Locale;
  volume: NormalizedScanVolume;
}) {
  const data = volume.buckets.map((row) => ({
    key: volume.mode === "hourly" ? row.key : row.key.slice(5) || row.key,
    count: row.count,
  }));
  if (!data.some((row) => row.count > 0)) {
    return <p className="text-sm text-ink-soft">{t(locale, "verification.emptyVolume")}</p>;
  }
  return (
    <div className="mt-2 h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="key" tick={{ fill: "var(--muted)", fontSize: 11 }} />
          <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} width={48} />
          <Tooltip content={<ChartTooltip locale={locale} />} />
          <Bar dataKey="count" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
