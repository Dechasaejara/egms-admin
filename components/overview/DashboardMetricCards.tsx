import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { iconTileToneAttrs, type ThemeTone } from "@/components/theme";
import { Card } from "@/components/ui/Card";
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

const METRIC_TONES: ThemeTone[] = ["primary", "info", "success", "warn", "accent"];

function metricTone(index: number): ThemeTone {
  return METRIC_TONES[index % METRIC_TONES.length];
}

function MetricCard({
  locale,
  metric,
  toneIndex,
}: {
  locale: Locale;
  metric: DashboardMetric;
  toneIndex: number;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const hint = dashboardMetricHint(locale, metric);
  const tone = metricTone(toneIndex);

  const body = (
    <>
      <div className="dashboard-metric-head">
        <span
          className={
            tone === "success"
              ? "mehbub-kpi-icon mehbub-kpi-icon--success"
              : tone === "warn"
                ? "mehbub-kpi-icon mehbub-kpi-icon--warning"
                : "mehbub-kpi-icon"
          }
          {...iconTileToneAttrs(tone)}
          aria-hidden
        >
          <NavIcon name={metric.icon} />
        </span>
        {metric.href ? (
          <NavIcon name="chevron" className="ui-icon-sm dashboard-metric-chevron" aria-hidden />
        ) : null}
      </div>
      <p className="ui-section-desc dashboard-metric-label">{title}</p>
      <p className="ui-metric-value dashboard-metric-value">{formatQty(metric.value, locale)}</p>
      {hint ? <p className="dashboard-metric-hint">{hint}</p> : null}
      {metric.queue && !hint ? (
        <p className="dashboard-metric-hint">{t(locale, "overview.queueHint")}</p>
      ) : null}
      <svg className="dashboard-metric-accent" viewBox="0 0 120 24" aria-hidden>
        <path
          d="M0 16 Q28 6 56 13 T112 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </>
  );

  if (metric.href) {
    return (
      <Card
        asChild
        pad
        interactive
        variant="outlined"
        tone={metric.queue ? "queue" : "default"}
        className="dashboard-metric-card"
      >
        <Link href={metric.href}>{body}</Link>
      </Card>
    );
  }

  return (
    <Card
      pad
      variant="outlined"
      tone={metric.queue ? "queue" : "default"}
      className="dashboard-metric-card"
    >
      {body}
    </Card>
  );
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
  let toneCursor = 0;

  return (
    <div className="space-y-6">
      {queueMetrics.length > 0 ? (
        <div className="dashboard-block">
          <DashboardSection
            title={t(locale, "overview.queues")}
            description={t(locale, "overview.queuesDescription")}
          />
          <div className="dashboard-kpi-row">
            {queueMetrics.slice(0, 4).map((metric) => {
              const index = toneCursor++;
              return (
                <MetricCard key={metric.id} locale={locale} metric={metric} toneIndex={index} />
              );
            })}
          </div>
        </div>
      ) : null}
      {totalMetrics.length > 0 ? (
        <div className="dashboard-block">
          <DashboardSection
            title={t(locale, "overview.totals")}
            description={t(locale, "overview.totalsDescription")}
          />
          <div className="space-y-5">
            {totalGroups.map(([groupKey, groupMetrics]) => (
              <div key={groupKey}>
                <h3 className="ui-section-eyebrow mb-3">
                  {dashboardMetricGroupLabel(locale, groupKey)}
                </h3>
                <div className="dashboard-kpi-row">
                  {groupMetrics.map((metric) => {
                    const index = toneCursor++;
                    return (
                      <MetricCard
                        key={metric.id}
                        locale={locale}
                        metric={metric}
                        toneIndex={index}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
