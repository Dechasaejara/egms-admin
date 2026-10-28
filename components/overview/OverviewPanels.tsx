import { AdminDashboardActivityAside } from "@/components/overview/AdminDashboardExtrasPanels";
import { DashboardPersonaLayout } from "@/components/layout/DashboardPersonaLayout";
import { DashboardLomeAdmin } from "@/components/overview/DashboardLomeAdmin";
import { DashboardLomeMetricStrip } from "@/components/overview/DashboardLomeMetricStrip";
import { DashboardLomeChartsRow } from "@/components/overview/DashboardLomeChartsRow";
import { DashboardPlatformCta } from "@/components/overview/DashboardPlatformCta";
import { DashboardSystemStatusCard } from "@/components/overview/DashboardSystemStatusCard";
import { DashboardQuickActions } from "@/components/overview/DashboardQuickActions";
import { DashboardChartTabs } from "@/components/overview/DashboardCharts";
import {
  DashboardAttentionList,
  DashboardMembershipSummary,
  DashboardQueueCards,
  DashboardRecentOrdersTable,
} from "@/components/overview/RoleDashboardPanels";
import { PageFailure } from "@/components/ui/QueryState";
import {
  adminDashboardExtras,
  mergeGatewayHealth,
  normalizeAdminDashboard,
} from "@/lib/admin-dashboard";
import {
  getAdminDashboard,
  getOrganizationDashboard,
  getTaxDashboard,
  getTaxDashboardAnalytics,
} from "@/lib/api/dashboard";
import { getHealth } from "@/lib/api/health";
import { dashboardPersona, canReadAnalytics } from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { normalizeAdminDashboard as normalizeDashboardTree } from "@/lib/dashboard";
import {
  organizationAttentionItems,
  recentStampOrders,
  taxDashboardQueues,
} from "@/lib/role-dashboard";
import {
  loadOverviewAnalyticsTrends,
  trendsFromTaxAnalyticsPayload,
} from "@/lib/overview-analytics";
import type { AnalyticsTrend, AuthUser } from "@/lib/api/types";
import { query, queryPublic } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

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

function TaxOverviewDashboard({
  locale,
  user,
  dashboard,
  analytics,
  health,
}: Awaited<ReturnType<typeof loadTaxDashboard>> & { locale: Locale; user: AuthUser }) {
  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  const queues = taxDashboardQueues(dashboard.data);
  const trends = analytics.ok ? trendsFromTaxAnalyticsPayload(analytics.data) : [];
  const model = mergeGatewayHealth(
    normalizeDashboardTree(dashboard.data),
    health.ok ? health.data : undefined,
  );

  const metrics = model.metrics;

  return (
    <DashboardPersonaLayout
      main={
        <>
          <DashboardQueueCards locale={locale} queues={queues} />
          <DashboardLomeMetricStrip locale={locale} metrics={metrics} />
          <DashboardLomeChartsRow locale={locale} trends={trends} series={model.series} />
          {model.series.length > 1 ? (
            <DashboardChartTabs locale={locale} series={model.series} />
          ) : null}
        </>
      }
      aside={
        <>
          <DashboardQuickActions locale={locale} user={user} />
          <DashboardSystemStatusCard
            locale={locale}
            healthStatus={model.healthStatus}
            healthItems={model.healthItems}
          />
          <DashboardPlatformCta locale={locale} />
        </>
      }
    />
  );
}

function OrganizationOverviewDashboard({
  locale,
  user,
  dashboard,
  health,
}: Awaited<ReturnType<typeof loadOrganizationDashboard>> & {
  locale: Locale;
  user: AuthUser;
}) {
  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  const attention = organizationAttentionItems(dashboard.data);
  const orders = recentStampOrders(dashboard.data);
  const model = mergeGatewayHealth(
    normalizeDashboardTree(dashboard.data),
    health.ok ? health.data : undefined,
  );
  const membership =
    dashboard.data.organization && typeof dashboard.data.organization === "object"
      ? (dashboard.data.organization as Record<string, unknown>)
      : dashboard.data;

  return (
    <DashboardPersonaLayout
      main={
        <>
          <DashboardAttentionList locale={locale} items={attention} />
          <DashboardLomeMetricStrip locale={locale} metrics={model.metrics} />
          <div className="dashboard-lome-split">
            <DashboardRecentOrdersTable locale={locale} rows={orders as Array<Record<string, unknown>>} />
            <DashboardMembershipSummary locale={locale} payload={membership} />
          </div>
          <DashboardChartTabs locale={locale} series={model.series} />
        </>
      }
      aside={
        <>
          <DashboardQuickActions locale={locale} user={user} />
          <DashboardSystemStatusCard
            locale={locale}
            healthStatus={model.healthStatus}
            healthItems={model.healthItems}
          />
        </>
      }
    />
  );
}

async function loadAdminDashboard() {
  const [dashboard, health] = await Promise.all([
    query((token) => getAdminDashboard(token)),
    queryPublic(() => getHealth()),
  ]);
  return { dashboard, health };
}

async function loadTaxDashboard() {
  const [dashboard, analytics, health] = await Promise.all([
    query((token) => getTaxDashboard(token)),
    query((token) => getTaxDashboardAnalytics(token)),
    queryPublic(() => getHealth()),
  ]);
  return { dashboard, analytics, health };
}

async function loadOrganizationDashboard() {
  const [dashboard, health] = await Promise.all([
    query((token) => getOrganizationDashboard(token)),
    queryPublic(() => getHealth()),
  ]);
  return { dashboard, health };
}

export async function OverviewDashboard({ locale }: { locale: Locale }) {
  const { user } = await requireSession();
  const persona = dashboardPersona(user);

  if (persona === "tax") {
    const data = await loadTaxDashboard();
    return <TaxOverviewDashboard locale={locale} user={user} {...data} />;
  }

  if (persona === "org") {
    const data = await loadOrganizationDashboard();
    return <OrganizationOverviewDashboard locale={locale} user={user} {...data} />;
  }

  if (persona === "admin") {
    const [data, trends] = await Promise.all([
      loadAdminDashboard(),
      canReadAnalytics(user) ? loadOverviewAnalyticsTrends() : Promise.resolve([]),
    ]);
    return (
      <AdminOverviewDashboard locale={locale} user={user} {...data} trends={trends} />
    );
  }

  return (
    <section className="card ui-surface-pad">
      <p className="ui-section-desc">{t(locale, "overview.noDashboard")}</p>
    </section>
  );
}

export function overviewDescriptionKey(persona: ReturnType<typeof dashboardPersona>) {
  switch (persona) {
    case "tax":
      return "overview.taxDescription";
    case "org":
      return "overview.orgDescription";
    case "none":
      return "overview.fieldOfficerDescription";
    default:
      return "overview.description";
  }
}

export function overviewTitleKey(persona: ReturnType<typeof dashboardPersona>) {
  switch (persona) {
    case "tax":
      return "overview.taxTitle";
    case "org":
      return "overview.orgTitle";
    default:
      return "overview.title";
  }
}
