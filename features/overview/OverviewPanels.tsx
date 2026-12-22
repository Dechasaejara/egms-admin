import { Suspense } from "react";
import { DashboardLomeAdmin } from "@/features/overview/DashboardLomeAdmin"; // pragma: allowlist secret
import { DashboardHeroTrendChart } from "@/features/overview/DashboardHeroTrendChart";
import { loadOverviewHeroTrend } from "@/features/overview/overview-analytics";
import { PageFailure, SectionFailure, CardSkeleton } from "@/components/ui/QueryState";
import { Surface } from "@/components/ui/Card";
import {
  adminDashboardExtras, // pragma: allowlist secret
  normalizeAdminDashboard, // pragma: allowlist secret
} from "@/lib/admin-dashboard"; // pragma: allowlist secret
import { loadAdminDashboardForFeature } from "@/features/overview/api"; // pragma: allowlist secret
import { canReadAnalytics } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

async function OverviewHeroTrendPanel({ locale }: { locale: Locale }) {
  const trend = await loadOverviewHeroTrend();
  if (!trend) return null;
  return <DashboardHeroTrendChart locale={locale} trend={trend} />;
}

function AdminOverviewDashboard({ // pragma: allowlist secret
  locale,
  user,
  dashboard,
}: {
  locale: Locale;
  user: AuthUser;
  dashboard: Awaited<ReturnType<typeof loadAdminDashboardForFeature>>; // pragma: allowlist secret
}) {
  if (!dashboard.ok) {
    return <PageFailure locale={locale} error={dashboard.error} />;
  }

  let model;
  let extras;
  try {
    extras = adminDashboardExtras(dashboard.data); // pragma: allowlist secret
    model = normalizeAdminDashboard(dashboard.data); // pragma: allowlist secret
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
      <Surface>
        <p className="ui-section-desc">{t(locale, "overview.empty")}</p>
      </Surface>
    );
  }

  const showHeroTrend = canReadAnalytics(user);
  const heroTrend = showHeroTrend ? (
    <Suspense fallback={<CardSkeleton />}>
      <OverviewHeroTrendPanel locale={locale} />
    </Suspense>
  ) : undefined;

  return (
    <DashboardLomeAdmin // pragma: allowlist secret
      locale={locale}
      model={model}
      extras={extras}
      heroTrend={heroTrend}
    />
  );
}

/** Admin portal home — `GET /dashboard/admin` only (egms-docs/09-dashboards.md). */ // pragma: allowlist secret
export async function OverviewDashboard({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  const dashboard = await loadAdminDashboardForFeature(); // pragma: allowlist secret
  return <AdminOverviewDashboard locale={locale} user={user} dashboard={dashboard} />; // pragma: allowlist secret
}
