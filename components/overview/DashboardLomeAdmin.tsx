import { Suspense, type ReactNode } from "react";
import { AdminDashboardActivityAside } from "@/components/overview/AdminDashboardExtrasPanels";
import { DashboardActivityTimeline } from "@/components/overview/DashboardActivityTimeline";
import { DashboardChartTabs } from "@/components/overview/DashboardCharts";
import { DashboardLomeChartsRow } from "@/components/overview/DashboardLomeChartsRow";
import { DashboardLomeMetricStrip } from "@/components/overview/DashboardLomeMetricStrip";
import { DashboardLomeRegistryTable } from "@/components/overview/DashboardLomeRegistryTable";
import { DashboardPlatformCta } from "@/components/overview/DashboardPlatformCta";
import { DashboardQuickActions } from "@/components/overview/DashboardQuickActions";
import { DashboardSystemStatusCard } from "@/components/overview/DashboardSystemStatusCard";
import { OverviewGatewayHealthPanel } from "@/components/overview/OverviewGatewayHealthPanel";
import type { AdminDashboardExtras } from "@/lib/admin-dashboard";
import type { AuthUser } from "@/lib/api/types";
import type { DashboardModel } from "@/lib/dashboard";
import { CardSkeleton } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";

export function DashboardLomeAdmin({
  locale,
  user,
  model,
  extras,
  heroTrend,
  streamGatewayHealth,
}: {
  locale: Locale;
  user: AuthUser;
  model: DashboardModel;
  extras: AdminDashboardExtras;
  heroTrend?: ReactNode;
  streamGatewayHealth?: boolean;
}) {
  const metrics = [...model.metrics.filter((m) => m.queue), ...model.metrics.filter((m) => !m.queue)];

  return (
    <div className="dashboard-lome">
      <div className="dashboard-lome-center">
        <DashboardLomeMetricStrip locale={locale} metrics={metrics} />
        <DashboardLomeChartsRow locale={locale} heroTrend={heroTrend} series={model.series} />
        <div className="dashboard-lome-split">
          <DashboardLomeRegistryTable locale={locale} extras={extras} />
          <DashboardActivityTimeline locale={locale} extras={extras} />
        </div>
        {model.series.length > 1 ? (
          <div className="dashboard-lome-more">
            <DashboardChartTabs locale={locale} series={model.series} />
          </div>
        ) : null}
      </div>
      <aside className="dashboard-lome-rail">
        <AdminDashboardActivityAside locale={locale} extras={extras} />
        <DashboardQuickActions locale={locale} user={user} />
        {streamGatewayHealth ? (
          <Suspense fallback={<CardSkeleton />}>
            <OverviewGatewayHealthPanel locale={locale} model={model} />
          </Suspense>
        ) : (
          <DashboardSystemStatusCard
            locale={locale}
            healthStatus={model.healthStatus}
            healthItems={model.healthItems}
          />
        )}
        <DashboardPlatformCta locale={locale} />
      </aside>
    </div>
  );
}
