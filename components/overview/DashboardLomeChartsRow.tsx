"use client";

import type { ReactNode } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { CHART_COLORS } from "@/components/overview/DashboardCharts";
import { DashboardSection } from "@/components/overview/DashboardSection";
import {
  dashboardSeriesHeroPriority,
  dashboardSeriesPresentation,
} from "@/lib/dashboard-labels";
import type { DashboardSeries } from "@/lib/dashboard";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";

function isUserActivitySeries(entry: DashboardSeries) {
  const raw = `${entry.id}.${entry.key}`.toLowerCase();
  return /\busers?\b/.test(raw) || raw.includes("activesessions");
}

function pickUserActivitySeries(series: DashboardSeries[]) {
  return series.find(isUserActivitySeries);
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
  heroTrend,
  series,
}: {
  locale: Locale;
  heroTrend?: ReactNode;
  series: DashboardSeries[];
}) {
  const withData = series.filter((entry) => entry.items.some((item) => item.value > 0));
  const breakdown =
    pickUserActivitySeries(withData) ??
    [...withData].sort(
      (left, right) => dashboardSeriesHeroPriority(left) - dashboardSeriesHeroPriority(right),
    )[0] ??
    series[0];
  const breakdownCopy = breakdown ? dashboardSeriesPresentation(locale, breakdown) : null;
  const userActivity = breakdown ? isUserActivitySeries(breakdown) : false;

  if (!heroTrend && !breakdown) return null;

  return (
    <div className="dashboard-lome-charts-row">
      {heroTrend}
      {breakdown ? (
        <section className="card dashboard-lome-chart-card">
          <DashboardSection
            title={
              userActivity
                ? t(locale, "overview.userActivityTitle")
                : (breakdownCopy?.title ?? t(locale, "overview.chartsTitle"))
            }
            description={
              userActivity
                ? t(locale, "overview.userActivityDescription")
                : (breakdownCopy?.description ?? t(locale, "overview.chartsDescription"))
            }
          />
          <CategoryDonut locale={locale} series={breakdown} />
        </section>
      ) : null}
    </div>
  );
}
