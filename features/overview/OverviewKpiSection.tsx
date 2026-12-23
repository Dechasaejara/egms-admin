import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  Inline,
  KpiWidget,
  KpiWidgetGrid,
  Stack,
} from "@dechasaejara/react";
import { AnimatedCounter } from "@/features/overview/AnimatedCounter";
import { NavIcon } from "@/components/layout/NavIcon";
import type { DashboardMetric } from "@/lib/dashboard";
import { dashboardMetricTitle } from "@/lib/dashboard-labels";
import { t, type Locale } from "@/lib/i18n";

function HeroKpiCard({
  locale,
  metric,
}: {
  locale: Locale;
  metric: DashboardMetric;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const body = (
    <Stack gap="md" className="egms-overview-hero-inner">
      <Inline gap="sm" align="center" justify="between">
        <p className="egms-overview-hero-label">{title}</p>
        <Badge size="sm" tone="success" variant="subtle" value={t(locale, "overview.kpiLiveBadge")} />
      </Inline>
      <p className="egms-overview-hero-value">
        <AnimatedCounter value={metric.value} locale={locale} />
      </p>
      <div className="egms-overview-hero-footer">
        {metric.href ? (
          <div className="egms-overview-hero-actions">
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="egms-overview-hero-action-btn"
            >
              <Link href={metric.href}>
                <NavIcon name={metric.icon} />
                <span>{t(locale, "overview.viewAll")}</span>
              </Link>
            </Button>
          </div>
        ) : (
          <p className="egms-overview-hero-label">{t(locale, "overview.kpiLiveBadge")}</p>
        )}
      </div>
    </Stack>
  );

  return (
    <Card
      padding="lg"
      className="egms-overview-hero-card egms-overview-animate"
      style={{ ["--stagger" as string]: "40ms" }}
    >
      {body}
    </Card>
  );
}

function MiniKpiCard({
  locale,
  metric,
  accent,
  staggerMs,
}: {
  locale: Locale;
  metric: DashboardMetric;
  accent?: boolean;
  staggerMs: number;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const widget = (
    <KpiWidget
      label={title}
      value={<AnimatedCounter value={metric.value} locale={locale} />}
      icon={<NavIcon name={metric.icon} />}
      tone={accent ? "warning" : "primary"}
      className={
        accent
          ? "egms-overview-mini-kpi egms-overview-mini-kpi--accent"
          : "egms-overview-mini-kpi"
      }
    />
  );

  return (
    <div
      className="egms-overview-animate egms-overview-mini-wrap"
      style={{ ["--stagger" as string]: `${staggerMs}ms` }}
    >
      {metric.href ? (
        <Link href={metric.href} className="egms-overview-mini-link">
          {widget}
        </Link>
      ) : (
        widget
      )}
    </div>
  );
}

export function OverviewKpiSection({
  locale,
  hero,
  miniMetrics,
}: {
  locale: Locale;
  hero?: DashboardMetric;
  miniMetrics: DashboardMetric[];
}) {
  if (!hero && miniMetrics.length === 0) return null;

  return (
    <div className="egms-overview-kpi-grid">
      {hero ? (
        <div className="egms-overview-hero">
          <HeroKpiCard locale={locale} metric={hero} />
        </div>
      ) : null}
      {miniMetrics.length > 0 ? (
        <KpiWidgetGrid className="egms-overview-mini-kpis egms-overview-mini-kpis--span">
          {miniMetrics.map((metric, index) => (
            <MiniKpiCard
              key={metric.id}
              locale={locale}
              metric={metric}
              accent={index === 0}
              staggerMs={90 + index * 40}
            />
          ))}
        </KpiWidgetGrid>
      ) : null}
    </div>
  );
}
