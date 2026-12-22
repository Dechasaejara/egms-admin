import type { ReactNode } from "react";
import Link from "next/link";
import { Stack } from "@dechasaejara/react";
import { DashboardChartTabs } from "@/features/overview/DashboardCharts";
import { DashboardLomeChartsRow } from "@/features/overview/DashboardLomeChartsRow";
import { DashboardLomeMetricStrip } from "@/features/overview/DashboardLomeMetricStrip";
import { DashboardLomeRegistryTable } from "@/features/overview/DashboardLomeRegistryTable";
import { DashboardSystemStatusCard } from "@/features/overview/DashboardSystemStatusCard";
import { Card } from "@/components/ui/Card";
import { NavIcon } from "@/components/layout/NavIcon";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard"; // pragma: allowlist secret
import type { DashboardModel } from "@/lib/dashboard";
import { dashboardMetricTitle } from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function HeroMetricCard({
  locale,
  metric,
}: {
  locale: Locale;
  metric: DashboardModel["metrics"][number];
}) {
  const title = dashboardMetricTitle(locale, metric);
  const inner = (
    <>
      <p className="egms-overview-hero-label">{title}</p>
      <p className="egms-overview-hero-value">{formatQty(metric.value, locale)}</p>
      {metric.href ? (
        <div className="egms-overview-hero-actions">
          <span className="egms-overview-hero-action egms-overview-hero-action--solid">
            <NavIcon name={metric.icon} />
            {t(locale, "overview.viewAll")}
          </span>
        </div>
      ) : null}
    </>
  );

  if (metric.href) {
    return (
      <Link href={metric.href} className="egms-overview-hero-card">
        {inner}
      </Link>
    );
  }

  return <div className="egms-overview-hero-card">{inner}</div>;
}

export function DashboardLomeAdmin({ // pragma: allowlist secret
  locale,
  model,
  extras,
  heroTrend,
}: {
  locale: Locale;
  model: DashboardModel;
  extras: AdminDashboardExtras; // pragma: allowlist secret
  heroTrend?: ReactNode;
}) {
  const metrics = [
    ...model.metrics.filter((m) => m.queue),
    ...model.metrics.filter((m) => !m.queue),
  ];
  const hero = metrics[0];
  const mini = metrics.slice(1, 5);

  return (
    <Stack gap="lg">
      <DashboardSystemStatusCard
        locale={locale}
        healthStatus={model.healthStatus}
        healthItems={model.healthItems}
      />
      <div className="egms-overview-kpi-grid">
        {hero ? (
          <div className="egms-overview-hero">
            <HeroMetricCard locale={locale} metric={hero} />
          </div>
        ) : null}
        {mini.length > 0 ? (
          <div className="egms-overview-mini-kpis egms-overview-mini-kpis--span">
            <DashboardLomeMetricStrip locale={locale} metrics={mini} />
          </div>
        ) : null}
        {heroTrend ? (
          <div className="egms-overview-trend egms-overview-panel">
            {heroTrend}
          </div>
        ) : null}
      </div>
      <div className="egms-overview-charts">
        <div className="egms-overview-charts-main">
          <DashboardLomeChartsRow locale={locale} series={model.series} />
        </div>
        <div className="egms-overview-charts-side">
          <DashboardLomeRegistryTable locale={locale} extras={extras} />
        </div>
      </div>
      {model.series.length > 1 ? (
        <Card pad variant="outlined">
          <DashboardChartTabs locale={locale} series={model.series} />
        </Card>
      ) : null}
    </Stack>
  );
}
