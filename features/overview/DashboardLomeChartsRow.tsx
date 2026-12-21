"use client";

import type { ReactNode } from "react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  DonutChart,
} from "@dechasaejara/react";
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
      label: statusLabel(locale, item.name),
      value: item.value,
    }));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (data.length === 0) {
    return <p className="ui-section-desc">{t(locale, "overview.noChart")}</p>;
  }

  return (
    <DonutChart
      data={data}
      size={168}
      thickness={22}
      centerLabel={t(locale, "overview.totalLabel")}
      centerValue={formatQty(total, locale)}
      ariaLabel={t(locale, "overview.chartsTitle")}
      showLegend
    />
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
    <div className="mehbub-dashboard-charts">
      {heroTrend}
      {breakdown ? (
        <Card variant="outlined" padding="md" className="mehbub-panel-side">
          <CardHeader>
            <CardTitle>
              {userActivity
                ? t(locale, "overview.userActivityTitle")
                : (breakdownCopy?.title ?? t(locale, "overview.chartsTitle"))}
            </CardTitle>
            <CardDescription>
              {userActivity
                ? t(locale, "overview.userActivityDescription")
                : (breakdownCopy?.description ?? t(locale, "overview.chartsDescription"))}
            </CardDescription>
          </CardHeader>
          <CategoryDonut locale={locale} series={breakdown} />
        </Card>
      ) : null}
    </div>
  );
}
