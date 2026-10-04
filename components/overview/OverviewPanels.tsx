import { AdminDashboardExtrasPanels } from "@/components/overview/AdminDashboardExtrasPanels";
import { DashboardChartTabs } from "@/components/overview/DashboardCharts";
import { DashboardHealthBanner } from "@/components/overview/DashboardHealthBanner";
import { DashboardMetricCards } from "@/components/overview/DashboardMetricCards";
import { OverviewTrendCharts } from "@/components/overview/OverviewTrendCharts";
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
import type { AnalyticsTrend } from "@/lib/api/types";
import { query, queryPublic } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

function AdminOverviewDashboard({
  locale,
  dashboard,
  health,
  trends,
}: Awaited<ReturnType<typeof loadAdminDashboard>> & {
  locale: Locale;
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
      <OverviewTrendCharts locale={locale} trends={trends} />
      <DashboardChartTabs locale={locale} series={model.series} />
      <AdminDashboardExtrasPanels locale={locale} extras={extras} />
    </div>
  );
}

function TaxOverviewDashboard({
  locale,
  dashboard,
  analytics,
  health,
}: Awaited<ReturnType<typeof loadTaxDashboard>> & { locale: Locale }) {
  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  const queues = taxDashboardQueues(dashboard.data);
  const trends = analytics.ok ? trendsFromTaxAnalyticsPayload(analytics.data) : [];
  const model = mergeGatewayHealth(
    normalizeDashboardTree(dashboard.data),
    health.ok ? health.data : undefined,
  );

  return (
    <div className="space-y-6">
      <DashboardHealthBanner
        locale={locale}
        healthStatus={model.healthStatus}
        healthItems={model.healthItems}
        generatedAt={model.generatedAt}
      />
      <DashboardQueueCards locale={locale} queues={queues} />
      <OverviewTrendCharts locale={locale} trends={trends} />
      <DashboardMetricCards locale={locale} metrics={model.metrics} />
      <DashboardChartTabs locale={locale} series={model.series} />
    </div>
  );
}

function OrganizationOverviewDashboard({
  locale,
  dashboard,
  health,
}: Awaited<ReturnType<typeof loadOrganizationDashboard>> & { locale: Locale }) {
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
    <div className="space-y-6">
      <DashboardAttentionList locale={locale} items={attention} />
      <DashboardMembershipSummary locale={locale} payload={membership} />
      <DashboardMetricCards locale={locale} metrics={model.metrics} />
      <DashboardChartTabs locale={locale} series={model.series} />
      <DashboardRecentOrdersTable locale={locale} rows={orders as Array<Record<string, unknown>>} />
    </div>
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
    return <TaxOverviewDashboard locale={locale} {...data} />;
  }

  if (persona === "org") {
    const data = await loadOrganizationDashboard();
    return <OrganizationOverviewDashboard locale={locale} {...data} />;
  }

  if (persona === "admin") {
    const [data, trends] = await Promise.all([
      loadAdminDashboard(),
      canReadAnalytics(user) ? loadOverviewAnalyticsTrends() : Promise.resolve([]),
    ]);
    return <AdminOverviewDashboard locale={locale} {...data} trends={trends} />;
  }

  return (
    <section className="card p-5 sm:p-6">
      <p className="text-sm text-ink-soft">{t(locale, "overview.noDashboard")}</p>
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
