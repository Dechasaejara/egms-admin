"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "@/components/overview/DashboardCharts";
import { DashboardSection } from "@/components/overview/DashboardSection";
import type { AnalyticsTrend } from "@/lib/api/types";
import type { DashboardSeries } from "@/lib/dashboard";
import {
  dashboardSeriesHeroPriority,
  dashboardSeriesPresentation,
} from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";

function HeroAreaChart({ locale, trend }: { locale: Locale; trend: AnalyticsTrend }) {
  const data = trend.points.map((point) => ({ date: point.date, value: point.value }));
  const hasData = data.some((row) => row.value > 0);

  return (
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
  );
}

function CategoryDonut({
  locale,
  series,
}: {
  locale: Locale;
  series: DashboardSeries;
}) {
  const data = series.items
    .filter((item) => item.value > 0)
    .map((item) => ({
      name: statusLabel(locale, item.name),
      value: item.value,
    }));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="dashboard-lome-donut-wrap">
      <div className="dashboard-lome-donut-chart">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="88%"
                paddingAngle={2}
                stroke="var(--background-canvas)"
                strokeWidth={2}
              >
                {data.map((item, index) => (
                  <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0];
                  return (
                    <div className="dashboard-tooltip">
                      <p>{row.name}</p>
                      <p>{row.value}</p>
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="ui-section-desc">{t(locale, "overview.noChart")}</p>
        )}
      </div>
      <p className="dashboard-lome-donut-total">
        <span className="ui-section-desc">{t(locale, "overview.totalLabel")}</span>
        <span className="ui-metric-value">{formatQty(total, locale)}</span>
      </p>
      <ul className="dashboard-lome-donut-legend">
        {data.map((item, index) => (
          <li key={item.name}>
            <span
              className="dashboard-swatch"
              style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
            />
            <span className="dashboard-lome-legend-label">{item.name}</span>
            <span className="font-mono text-sm text-foreground-muted">
              {total > 0 ? `${Math.round((item.value / total) * 100)}%` : "—"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DashboardLomeChartsRow({
  locale,
  trends,
  series,
}: {
  locale: Locale;
  trends: AnalyticsTrend[];
  series: DashboardSeries[];
}) {
  const trend = trends[0];
  const breakdown =
    [...series]
      .filter((entry) => entry.items.some((item) => item.value > 0))
      .sort(
        (left, right) =>
          dashboardSeriesHeroPriority(left) - dashboardSeriesHeroPriority(right),
      )[0] ?? series[0];
  const breakdownCopy = breakdown ? dashboardSeriesPresentation(locale, breakdown) : null;

  if (!trend && !breakdown) return null;

  return (
    <div className="dashboard-lome-charts-row">
      {trend ? (
        <section className="card dashboard-lome-chart-card ui-surface-pad">
          <DashboardSection
            title={t(locale, "overview.trendsTitle")}
            description={t(locale, "overview.trendsDescription")}
          />
          <HeroAreaChart locale={locale} trend={trend} />
        </section>
      ) : null}
      {breakdown ? (
        <section className="card dashboard-lome-chart-card ui-surface-pad">
          <DashboardSection
            title={breakdownCopy?.title ?? t(locale, "overview.chartsTitle")}
            description={
              breakdownCopy?.description ?? t(locale, "overview.chartsDescription")
            }
          />
          <CategoryDonut locale={locale} series={breakdown} />
        </section>
      ) : null}
    </div>
  );
}
