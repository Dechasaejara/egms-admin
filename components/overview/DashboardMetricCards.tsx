import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { DashboardSection } from "@/components/overview/DashboardSection";
import type { DashboardMetric } from "@/lib/dashboard";
import {
  dashboardMetricGroupKey,
  dashboardMetricGroupLabel,
  dashboardMetricHint,
  dashboardMetricTitle,
} from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function MetricCard({
  locale,
  metric,
}: {
  locale: Locale;
  metric: DashboardMetric;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const hint = dashboardMetricHint(locale, metric);
  const cardClass = [
    "card",
    "dashboard-metric-card",
    "p-5",
    metric.href ? "card-interactive" : "",
    metric.queue ? "card-queue" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const body = (
    <>
      <div className="dashboard-metric-icon" aria-hidden>
        <NavIcon name={metric.icon} />
      </div>
      <p className="dashboard-metric-label">{title}</p>
      <p className="dashboard-metric-value">{formatQty(metric.value, locale)}</p>
      {hint ? <p className="dashboard-metric-hint">{hint}</p> : null}
      {metric.queue && !hint ? (
        <p className="dashboard-metric-hint">{t(locale, "overview.queueHint")}</p>
      ) : null}
    </>
  );

  if (metric.href) {
    return (
      <Link href={metric.href} className={cardClass}>
        {body}
      </Link>
    );
  }

  return <article className={cardClass}>{body}</article>;
}

function groupMetrics(metrics: DashboardMetric[]) {
  const groups = new Map<string, DashboardMetric[]>();
  for (const metric of metrics) {
    const key = dashboardMetricGroupKey(metric);
    const list = groups.get(key) ?? [];
    list.push(metric);
    groups.set(key, list);
  }
  return [...groups.entries()];
}

export function DashboardMetricCards({
  locale,
  metrics,
}: {
  locale: Locale;
  metrics: DashboardMetric[];
}) {
  if (metrics.length === 0) return null;

  const queueMetrics = metrics.filter((metric) => metric.queue);
  const totalMetrics = metrics.filter((metric) => !metric.queue);
  const totalGroups = groupMetrics(totalMetrics);

  return (
    <div className="space-y-6">
      {queueMetrics.length > 0 ? (
        <section className="card dashboard-section-card p-5 sm:p-6">
          <DashboardSection
            title={t(locale, "overview.queues")}
            description={t(locale, "overview.queuesDescription")}
          />
          <div className="dashboard-metric-grid mt-5">
            {queueMetrics.slice(0, 4).map((metric) => (
              <MetricCard key={metric.id} locale={locale} metric={metric} />
            ))}
          </div>
        </section>
      ) : null}
      {totalMetrics.length > 0 ? (
        <section className="card dashboard-section-card p-5 sm:p-6">
          <DashboardSection
            title={t(locale, "overview.totals")}
            description={t(locale, "overview.totalsDescription")}
          />
          <div className="mt-5 space-y-5">
            {totalGroups.map(([groupKey, groupMetrics]) => (
              <div key={groupKey}>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  {dashboardMetricGroupLabel(locale, groupKey)}
                </h3>
                <div className="dashboard-metric-grid">
                  {groupMetrics.map((metric) => (
                    <MetricCard key={metric.id} locale={locale} metric={metric} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
