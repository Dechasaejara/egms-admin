import type { ReactNode } from "react";
import { DashboardChartTabs } from "@/components/overview/DashboardCharts";
import { DashboardLomeChartsRow } from "@/components/overview/DashboardLomeChartsRow";
import { DashboardLomeMetricStrip } from "@/components/overview/DashboardLomeMetricStrip";
import { DashboardLomeRegistryTable } from "@/components/overview/DashboardLomeRegistryTable";
import { DashboardSystemStatusCard } from "@/components/overview/DashboardSystemStatusCard";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard";
import type { DashboardModel } from "@/lib/dashboard";
import { type Locale } from "@/lib/i18n";

export function DashboardLomeAdmin({
  locale,
  model,
  extras,
  heroTrend,
}: {
  locale: Locale;
  model: DashboardModel;
  extras: AdminDashboardExtras;
  heroTrend?: ReactNode;
}) {
  const metrics = [...model.metrics.filter((m) => m.queue), ...model.metrics.filter((m) => !m.queue)];

  const systemStatus = (
    <DashboardSystemStatusCard
      locale={locale}
      healthStatus={model.healthStatus}
      healthItems={model.healthItems}
    />
  );

  return (
    <div className="dashboard-lome">
      <div className="dashboard-lome-center">
        {systemStatus}
        <DashboardLomeMetricStrip locale={locale} metrics={metrics} />
        <DashboardLomeChartsRow locale={locale} heroTrend={heroTrend} series={model.series} />
        <DashboardLomeRegistryTable locale={locale} extras={extras} />
        {model.series.length > 1 ? (
          <div className="dashboard-lome-more">
            <DashboardChartTabs locale={locale} series={model.series} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
