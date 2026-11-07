import { DashboardLomeAdmin } from "@/components/overview/DashboardLomeAdmin";
import { PageFailure } from "@/components/ui/QueryState";
import {
  adminDashboardExtras,
  mergeGatewayHealth,
  normalizeAdminDashboard,
} from "@/lib/admin-dashboard";
import { getAdminDashboard } from "@/lib/api/dashboard";
import { getHealth } from "@/lib/api/health";
import { canReadAnalytics } from "@/lib/auth/permissions";
import { loadOverviewAnalyticsTrends } from "@/lib/overview-analytics";
import type { AnalyticsTrend, AuthUser } from "@/lib/api/types";
import { query, queryPublic } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

async function loadAdminDashboard() {
  const [dashboard, health] = await Promise.all([
    query((token) => getAdminDashboard(token)),
    queryPublic(() => getHealth()),
  ]);
  return { dashboard, health };
}

function AdminOverviewDashboard({
  locale,
  user,
  dashboard,
  health,
  trends,
}: Awaited<ReturnType<typeof loadAdminDashboard>> & {
  locale: Locale;
  user: AuthUser;
  trends: AnalyticsTrend[];
}) {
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
    trends.length === 0 &&
    !model.healthStatus &&
    model.healthItems.length === 0 &&
    extras.activeSessions === undefined &&
    !extras.auditEvents &&
    (extras.failedBatches?.length ?? 0) === 0 &&
    (extras.recentUidPolicies?.length ?? 0) === 0;

  if (empty) {
    return (
      <section className="card ui-surface-pad">
        <p className="ui-section-desc">{t(locale, "overview.empty")}</p>
      </section>
    );
  }

  return (
    <DashboardLomeAdmin
      locale={locale}
      user={user}
      model={model}
      extras={extras}
      trends={trends}
    />
  );
}

/** Admin portal home — `GET /dashboard/admin` only (docs/update 11/09-dashboards.md). */
export async function OverviewDashboard({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  const [data, trends] = await Promise.all([
    loadAdminDashboard(),
    canReadAnalytics(user) ? loadOverviewAnalyticsTrends() : Promise.resolve([]),
  ]);
  return <AdminOverviewDashboard locale={locale} user={user} {...data} trends={trends} />;
}
