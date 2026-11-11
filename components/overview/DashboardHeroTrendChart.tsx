"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardSection } from "@/components/overview/DashboardSection";
import type { AnalyticsTrend } from "@/lib/api/types";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DashboardHeroTrendChart({
  locale,
  trend,
}: {
  locale: Locale;
  trend: AnalyticsTrend;
}) {
  const data = trend.points.map((point) => ({ date: point.date, value: point.value }));
  const hasData = data.some((row) => row.value > 0);

  return (
    <section className="card dashboard-lome-chart-card ui-surface-pad">
      <DashboardSection
        title={t(locale, "overview.trendsTitle")}
        description={t(locale, "overview.trendsDescription")}
      />
      <div className="dashboard-lome-chart-area">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="lome-area-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: "var(--foreground-muted)", fontSize: 11 }}
                tickFormatter={(value) => String(value).slice(5)}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "var(--foreground-muted)", fontSize: 11 }}
                width={44}
                axisLine={false}
                tickLine={false}
              />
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
                stroke="var(--primary)"
                fill="url(#lome-area-fill)"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="ui-section-desc">{t(locale, "analytics.noData")}</p>
        )}
      </div>
    </section>
  );
}
