import Link from "next/link";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  KpiWidget,
  KpiWidgetGrid,
  Stack,
} from "@dechasaejara/react";
import { AnimatedCounter } from "@/features/overview/AnimatedCounter";
import { DashboardChartTabs } from "@/features/overview/DashboardCharts";
import { DashboardSystemStatusCard } from "@/features/overview/DashboardSystemStatusCard";
import type { OverviewLayoutModel } from "@/features/overview/overview-layout";
import { BilingualName } from "@/components/ui/Bilingual";
import { NavIcon } from "@/components/layout/NavIcon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dashboardMetricTitle } from "@/lib/dashboard-labels";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function OverviewRegistryCard({
  locale,
  extras,
}: {
  locale: Locale;
  extras: OverviewLayoutModel["extras"];
}) {
  const policies = extras.recentUidPolicies ?? [];
  const batches = extras.failedBatches ?? [];
  const rows =
    policies.length > 0
      ? policies.slice(0, 6).map((item) => ({
          id: item.id,
          primary: item.code ?? item.id.slice(0, 8),
          secondary: (
            <BilingualName key={item.id} en={item.nameEn} am={item.nameAm} locale={locale} />
          ),
          status: item.status,
          date: undefined as string | undefined,
          href: `/uid-policies/${item.id}`,
        }))
      : batches.slice(0, 6).map((item) => ({
          id: item.id,
          primary: item.id.slice(0, 8),
          secondary: item.reason ?? "—",
          status: "FAILED",
          date: undefined,
          href: undefined as string | undefined,
        }));

  if (rows.length === 0) return null;

  return (
    <Card
      variant="outlined"
      padding="md"
      className="egms-overview-animate"
      style={{ ["--stagger" as string]: "450ms" }}
    >
      <div className="egms-dashboard-table-head">
        <CardHeader>
          <CardTitle>{t(locale, "overview.recentRegistryTitle")}</CardTitle>
          <CardDescription>{t(locale, "overview.recentRegistryDesc")}</CardDescription>
        </CardHeader>
        <Link href="/uid-policies" className="ui-link egms-dashboard-view-all">
          {t(locale, "overview.viewAll")}
        </Link>
      </div>
      <div className="table-scroll">
        <table className="ui-table egms-overview-table">
          <thead>
            <tr>
              <th>{t(locale, "common.code")}</th>
              <th>{t(locale, "common.name")}</th>
              <th>{t(locale, "common.status")}</th>
              <th>{t(locale, "common.created")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.id}
                className="egms-overview-row-animate"
                style={{ ["--stagger" as string]: `${480 + index * 40}ms` }}
              >
                <td className="font-mono">
                  {row.href ? (
                    <Link href={row.href} className="ui-link">
                      {row.primary}
                    </Link>
                  ) : (
                    row.primary
                  )}
                </td>
                <td>{row.secondary}</td>
                <td>
                  <StatusBadge status={row.status} locale={locale} />
                </td>
                <td className="text-foreground-muted">{formatDate(row.date, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function OverviewActivityCard({
  locale,
  extras,
}: {
  locale: Locale;
  extras: OverviewLayoutModel["extras"];
}) {
  const sessions = extras.activeSessions;
  const auditTotal =
    extras.auditEvents && typeof extras.auditEvents === "object"
      ? Object.values(extras.auditEvents).reduce<number>((sum, raw) => {
          if (typeof raw === "number" && Number.isFinite(raw)) return sum + raw;
          return sum;
        }, 0)
      : undefined;

  if (sessions === undefined && auditTotal === undefined) return null;

  return (
    <Card
      variant="outlined"
      padding="md"
      className="egms-overview-animate"
      style={{ ["--stagger" as string]: "500ms" }}
    >
      <CardHeader>
        <CardTitle>{t(locale, "overview.activityTitle")}</CardTitle>
        <CardDescription>{t(locale, "overview.activityDescription")}</CardDescription>
      </CardHeader>
      <KpiWidgetGrid className="egms-overview-activity-grid">
        {sessions !== undefined ? (
          <KpiWidget
            label={t(locale, "overview.activeSessions")}
            value={<AnimatedCounter value={sessions} locale={locale} />}
            icon={<NavIcon name="users" />}
            tone="primary"
          />
        ) : null}
        {auditTotal !== undefined ? (
          <KpiWidget
            label={t(locale, "overview.audit24h")}
            value={<AnimatedCounter value={auditTotal} locale={locale} />}
            icon={<NavIcon name="audit" />}
            tone="success"
          />
        ) : null}
      </KpiWidgetGrid>
    </Card>
  );
}

function RemainingMetrics({
  locale,
  metrics,
}: {
  locale: Locale;
  metrics: OverviewLayoutModel["remainingMetrics"];
}) {
  if (metrics.length === 0) return null;

  return (
    <Card
      variant="outlined"
      padding="md"
      className="egms-overview-animate egms-overview-registry-totals"
      style={{ ["--stagger" as string]: "420ms" }}
    >
      <CardHeader>
        <CardTitle>{t(locale, "overview.totals")}</CardTitle>
        <CardDescription>{t(locale, "overview.totalsDescription")}</CardDescription>
      </CardHeader>
      <KpiWidgetGrid>
        {metrics.map((metric, index) => {
          const body = (
            <KpiWidget
              label={dashboardMetricTitle(locale, metric)}
              value={<AnimatedCounter value={metric.value} locale={locale} />}
              icon={<NavIcon name={metric.icon} />}
              tone={metric.queue ? "warning" : "primary"}
            />
          );
          return metric.href ? (
            <Link
              key={metric.id}
              href={metric.href}
              className="egms-overview-mini-link egms-overview-animate"
              style={{ ["--stagger" as string]: `${440 + index * 40}ms` }}
            >
              {body}
            </Link>
          ) : (
            <div
              key={metric.id}
              className="egms-overview-animate"
              style={{ ["--stagger" as string]: `${440 + index * 40}ms` }}
            >
              {body}
            </div>
          );
        })}
      </KpiWidgetGrid>
    </Card>
  );
}

export function OverviewLowerSummary({
  locale,
  layout,
}: {
  locale: Locale;
  layout: OverviewLayoutModel;
}) {
  const hasCharts = layout.series.length > 1;
  const hasContent =
    layout.showSystemStatus ||
    layout.showRegistry ||
    layout.remainingMetrics.length > 0 ||
    layout.extras.activeSessions !== undefined ||
    layout.extras.auditEvents !== undefined ||
    hasCharts;

  if (!hasContent) return null;

  const hasLowerSplit =
    layout.showRegistry ||
    layout.showSystemStatus ||
    layout.extras.activeSessions !== undefined ||
    layout.extras.auditEvents !== undefined;

  return (
    <Stack gap="lg" className="egms-overview-lower">
      <RemainingMetrics locale={locale} metrics={layout.remainingMetrics} />
      {hasLowerSplit ? (
      <div
        className={
          layout.showRegistry || layout.showSystemStatus
            ? "egms-overview-lower-grid"
            : "egms-overview-lower-grid egms-overview-lower-grid--solo"
        }
      >
        <div className="egms-overview-lower-main">
          {layout.showRegistry ? (
            <OverviewRegistryCard locale={locale} extras={layout.extras} />
          ) : null}
        </div>
        <div className="egms-overview-lower-side">
          {layout.showSystemStatus ? (
            <div
              className="egms-overview-animate"
              style={{ ["--stagger" as string]: "500ms" }}
            >
              <DashboardSystemStatusCard
                locale={locale}
                healthStatus={layout.healthStatus}
                healthItems={layout.healthItems}
              />
            </div>
          ) : null}
          <OverviewActivityCard locale={locale} extras={layout.extras} />
        </div>
      </div>
      ) : null}
      {hasCharts ? (
        <Card
          variant="outlined"
          padding="md"
          className="egms-overview-animate"
          style={{ ["--stagger" as string]: "540ms" }}
        >
          <DashboardChartTabs locale={locale} series={layout.series} />
        </Card>
      ) : null}
    </Stack>
  );
}
