"use client";

import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import type { DashboardMetric } from "@/lib/dashboard";
import { dashboardMetricTitle } from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import type { Locale } from "@/lib/i18n";

function KpiCard({
  locale,
  metric,
  accent,
}: {
  locale: Locale;
  metric: DashboardMetric;
  accent?: boolean;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const className = accent
    ? "egms-overview-mini-card egms-overview-mini-card--accent"
    : "egms-overview-mini-card";

  const body = (
    <>
      <span className="mehbub-kpi-icon" aria-hidden>
        <NavIcon name={metric.icon} />
      </span>
      <p className="egms-overview-mini-value">{formatQty(metric.value, locale)}</p>
      <p className="egms-overview-mini-label">{title}</p>
    </>
  );

  if (metric.href) {
    return (
      <Link href={metric.href} className={className}>
        {body}
      </Link>
    );
  }

  return <div className={className}>{body}</div>;
}

export function DashboardLomeMetricStrip({
  locale,
  metrics,
}: {
  locale: Locale;
  metrics: DashboardMetric[];
}) {
  const row = metrics.slice(0, 4);
  if (row.length === 0) return null;

  return (
    <div className="egms-overview-mini-kpis">
      {row.map((metric, index) => (
        <KpiCard
          key={metric.id}
          locale={locale}
          metric={metric}
          accent={index === 0}
        />
      ))}
    </div>
  );
}
