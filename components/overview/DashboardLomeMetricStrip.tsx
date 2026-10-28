import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { iconTileToneAttrs, type ThemeTone } from "@/components/theme";
import type { DashboardMetric } from "@/lib/dashboard";
import { dashboardMetricHint, dashboardMetricTitle } from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

const TONES: ThemeTone[] = ["primary", "info", "success", "warn"];

function Sparkline() {
  return (
    <svg className="dashboard-lome-sparkline" viewBox="0 0 88 32" aria-hidden>
      <path
        d="M0 24 L16 18 L32 22 L48 12 L64 16 L88 8 V32 H0 Z"
        fill="currentColor"
        opacity="0.16"
      />
      <path
        d="M0 24 L16 18 L32 22 L48 12 L64 16 L88 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LomeKpi({
  locale,
  metric,
  tone,
}: {
  locale: Locale;
  metric: DashboardMetric;
  tone: ThemeTone;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const hint = dashboardMetricHint(locale, metric);
  const shell = (
    <>
      <div className="dashboard-lome-kpi-top">
        <div className="icon-tile dashboard-lome-kpi-icon" {...iconTileToneAttrs(tone)} aria-hidden>
          <NavIcon name={metric.icon} />
        </div>
        <Sparkline />
      </div>
      <p className="ui-section-desc dashboard-lome-kpi-label">{title}</p>
      <p className="ui-metric-value dashboard-lome-kpi-value">{formatQty(metric.value, locale)}</p>
      <p className="dashboard-lome-kpi-delta">
        {hint ?? t(locale, "overview.metricTrendPlaceholder")}
      </p>
    </>
  );

  const className = `card dashboard-lome-kpi ui-surface-pad${metric.href ? " card-interactive" : ""}`;

  if (metric.href) {
    return (
      <Link href={metric.href} className={className}>
        {shell}
      </Link>
    );
  }
  return <article className={className}>{shell}</article>;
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
    <div className="dashboard-lome-kpi-row">
      {row.map((metric, index) => (
        <LomeKpi key={metric.id} locale={locale} metric={metric} tone={TONES[index % TONES.length]} />
      ))}
    </div>
  );
}
