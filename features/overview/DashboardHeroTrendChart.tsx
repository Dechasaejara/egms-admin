"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@dechasaejara/react";
import type { AnalyticsTrend } from "@/lib/api/types";
import { evenlySpacedTicks } from "@/features/overview/chart-ticks";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function DashboardHeroTrendChart({
  locale,
  trend,
}: {
  locale: Locale;
  trend: AnalyticsTrend;
}) {
  const data = trend.points.map((point) => ({ date: point.date, value: point.value }));
  const hasData = data.some((row) => row.value > 0);
  const xTicks = evenlySpacedTicks(
    data.map((row) => row.date),
    data.length > 14 ? 7 : 6,
  );
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    setAnimate(!prefersReducedMotion());
  }, []);

  return (
    <Card
      variant="outlined"
      padding="md"
      className="mehbub-panel-grow egms-overview-trend-card"
    >
      <CardHeader>
        <CardTitle>{t(locale, "overview.trendsTitle")}</CardTitle>
        <CardDescription>{t(locale, "overview.trendsDescription")}</CardDescription>
      </CardHeader>
      <div
        className={
          animate
            ? "egms-dashboard-chart-area egms-overview-chart-enter"
            : "egms-dashboard-chart-area"
        }
      >
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="egms-area-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--primary, var(--agency-color-primary))"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--primary, var(--agency-color-primary))"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--border, var(--agency-color-border))"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                ticks={xTicks}
                interval={0}
                minTickGap={28}
                tick={{
                  fill: "var(--foreground-muted, var(--agency-color-muted))",
                  fontSize: 11,
                }}
                tickFormatter={(value) => String(value).slice(5)}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{
                  fill: "var(--foreground-muted, var(--agency-color-muted))",
                  fontSize: 11,
                }}
                width={40}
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
                stroke="var(--primary, var(--agency-color-primary))"
                fill="url(#egms-area-fill)"
                strokeWidth={2.5}
                isAnimationActive={animate}
                animationDuration={620}
                animationEasing="ease-out"
                className="egms-overview-area-path"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="ui-section-desc">{t(locale, "analytics.noData")}</p>
        )}
      </div>
    </Card>
  );
}
