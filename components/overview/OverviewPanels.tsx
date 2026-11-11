import { Suspense } from "react";
import { DashboardLomeAdmin } from "@/components/overview/DashboardLomeAdmin";
import { OverviewHeroTrendPanel } from "@/components/overview/OverviewHeroTrendPanel";
import { PageFailure, SectionFailure, CardSkeleton } from "@/components/ui/QueryState";
import {
  adminDashboardExtras,
  normalizeAdminDashboard,
} from "@/lib/admin-dashboard";
import { getAdminDashboard } from "@/lib/api/dashboard";
import { canReadAnalytics } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { query } from "@/lib/query";
import { t, type Locale } from "@/lib/i18n";

async function loadAdminDashboard() {
  return query((token) => getAdminDashboard(token));
}

function AdminOverviewDashboard({
  locale,
  user,
  dashboard,
}: {
  locale: Locale;
  user: AuthUser;
  dashboard: Awaited<ReturnType<typeof loadAdminDashboard>>;
}) {
  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  let model;
  let extras;
  try {
    extras = adminDashboardExtras(dashboard.data);
    model = normalizeAdminDashboard(dashboard.data);
  } catch {
    return <SectionFailure locale={locale} message={t(locale, "error.unavailable")} />;
  }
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
      <section className="card ui-surface-pad">
        <p className="ui-section-desc">{t(locale, "overview.empty")}</p>
      </section>
    );
  }

  const showHeroTrend = canReadAnalytics(user);
  const heroTrend = showHeroTrend ? (
    <Suspense fallback={<CardSkeleton />}>
      <OverviewHeroTrendPanel locale={locale} />
    </Suspense>
  ) : undefined;

  const streamGatewayHealth =
    !model.healthStatus && model.healthItems.length === 0;

  return (
    <DashboardLomeAdmin
      locale={locale}
      user={user}
      model={model}
      extras={extras}
      heroTrend={heroTrend}
      streamGatewayHealth={streamGatewayHealth}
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
  const dashboard = await loadAdminDashboard();
  return <AdminOverviewDashboard locale={locale} user={user} dashboard={dashboard} />;
}
