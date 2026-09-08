"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "@/components/overview/DashboardCharts";
import type { AnalyticsTrend } from "@/lib/api/types";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function AnalyticsTrendPanel({
  locale,
  trend,
  metricLabel,
}: {
  locale: Locale;
  trend: AnalyticsTrend;
  metricLabel: string;
}) {
  const data = trend.points.map((point) => ({
    date: point.date,
    value: point.value,
  }));
  const hasData = data.some((row) => row.value > 0);

  return (
    <article className="card dashboard-chart-card p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
        {t(locale, "analytics.trend")}
      </p>
      <h3 className="mt-1 font-semibold text-ink">{metricLabel}</h3>
      {hasData ? (
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickFormatter={(value) => String(value).slice(5)}
              />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} width={48} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="dashboard-tooltip">
                      <p>{label}</p>
                      <p>{formatQty(Number(payload[0].value), locale)}</p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={CHART_COLORS[0]}
                fill={CHART_COLORS[0]}
                fillOpacity={0.15}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHART_COLORS[0]}
                strokeWidth={2}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-soft">{t(locale, "analytics.noData")}</p>
      )}
    </article>
  );
}

export function AnalyticsTrendLine({
  locale,
  trend,
}: {
  locale: Locale;
  trend: AnalyticsTrend;
}) {
  const data = trend.points.map((point) => ({ date: point.date, value: point.value }));
  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <XAxis dataKey="date" hide />
          <YAxis hide />
          <Line type="monotone" dataKey="value" stroke={CHART_COLORS[1]} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
