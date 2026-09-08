import { AdminDashboardExtrasPanels } from "@/components/overview/AdminDashboardExtrasPanels";
import { PageFailure } from "@/components/ui/QueryState";
import { DashboardChartTabs } from "@/components/overview/DashboardCharts";
import { DashboardHealthBanner } from "@/components/overview/DashboardHealthBanner";
import { DashboardMetricCards } from "@/components/overview/DashboardMetricCards";
import {
  adminDashboardExtras,
  mergeGatewayHealth,
  normalizeAdminDashboard,
} from "@/lib/admin-dashboard";
import { getAdminDashboard } from "@/lib/api/dashboard";
import { getHealth } from "@/lib/api/health";
import { query, queryPublic } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

export async function OverviewDashboard({ locale }: { locale: Locale }) {
  const [dashboard, health] = await Promise.all([
    query((token) => getAdminDashboard(token)),
    queryPublic(() => getHealth()),
  ]);

  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  const extras = adminDashboardExtras(dashboard.data);
  const model = mergeGatewayHealth(
    normalizeAdminDashboard(dashboard.data),
    health.ok ? health.data : undefined,
  );
  const empty =
    model.metrics.length === 0 &&
    model.series.length === 0 &&
    !model.healthStatus &&
    model.healthItems.length === 0 &&
    extras.activeSessions === undefined &&
    !extras.auditEvents &&
    (extras.failedBatches?.length ?? 0) === 0 &&
    (extras.recentUidPolicies?.length ?? 0) === 0;

  if (empty) {
    return (
      <section className="card p-5 sm:p-6">
        <p className="text-sm text-ink-soft">{t(locale, "overview.empty")}</p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <DashboardHealthBanner
        locale={locale}
        healthStatus={model.healthStatus}
        healthItems={model.healthItems}
        generatedAt={model.generatedAt}
      />
      <DashboardMetricCards locale={locale} metrics={model.metrics} />
      <DashboardChartTabs locale={locale} series={model.series} />
      <AdminDashboardExtrasPanels locale={locale} extras={extras} />
    </div>
  );
}
