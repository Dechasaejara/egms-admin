import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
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
        <section>
          <div className="mb-3 space-y-1">
            <h2 className="text-sm font-semibold text-ink">{t(locale, "overview.queues")}</h2>
            <p className="text-sm text-ink-soft">{t(locale, "overview.queuesDescription")}</p>
          </div>
          <div className="dashboard-metric-grid">
            {queueMetrics.slice(0, 4).map((metric) => (
              <MetricCard key={metric.id} locale={locale} metric={metric} />
            ))}
          </div>
        </section>
      ) : null}
      {totalMetrics.length > 0 ? (
        <section>
          <div className="mb-4 space-y-1">
            <h2 className="text-sm font-semibold text-ink">{t(locale, "overview.totals")}</h2>
            <p className="text-sm text-ink-soft">{t(locale, "overview.totalsDescription")}</p>
          </div>
          <div className="space-y-5">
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
