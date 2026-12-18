"use client";

import Link from "next/link";
import {
  Card,
  Inline,
  PageStat,
  Sparkline,
  Stack,
  Tag,
} from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import type { DashboardMetric } from "@/lib/dashboard";
import { dashboardMetricHint, dashboardMetricTitle } from "@/lib/dashboard-labels";
import { formatQty } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

type TagTone = "green" | "amber" | "blue" | "red" | "neutral";
type SparkTone = "primary" | "success" | "warning" | "danger";

const TONES: Array<{
  tag: TagTone;
  icon?: "success" | "warning" | "danger";
  spark: SparkTone;
}> = [
  { tag: "blue", spark: "primary" },
  { tag: "blue", spark: "primary" },
  { tag: "green", icon: "success", spark: "success" },
  { tag: "amber", icon: "warning", spark: "warning" },
];

function sparkValues(seed: number) {
  const base = Math.max(4, Math.round(Math.log10(Math.max(seed, 1) + 1) * 10));
  return Array.from({ length: 10 }, (_, i) => {
    const wave = ((i * 17 + seed) % 9) - 4;
    return Math.max(1, base + wave + (i % 3));
  });
}

function KpiCard({
  locale,
  metric,
  toneIndex,
}: {
  locale: Locale;
  metric: DashboardMetric;
  toneIndex: number;
}) {
  const title = dashboardMetricTitle(locale, metric);
  const hint = dashboardMetricHint(locale, metric) ?? t(locale, "overview.metricTrendPlaceholder");
  const tone = TONES[toneIndex % TONES.length];
  const iconClass = tone.icon
    ? `mehbub-kpi-icon mehbub-kpi-icon--${tone.icon}`
    : "mehbub-kpi-icon";

  const body = (
    <>
      <Inline gap="sm" align="start" justify="between">
        <Stack gap="xs">
          <PageStat label={title} value={formatQty(metric.value, locale)} />
          <Tag size="sm" tone={tone.tag}>
            {hint}
          </Tag>
        </Stack>
        <span className={iconClass} aria-hidden>
          <NavIcon name={metric.icon} />
        </span>
      </Inline>
      <div className="egms-dashboard-spark">
        <Sparkline
          values={sparkValues(metric.value)}
          tone={tone.spark}
          height={44}
          ariaLabel={title}
        />
      </div>
    </>
  );

  if (metric.href) {
    return (
      <Card asChild variant="outlined" padding="md" interactive>
        <Link href={metric.href} className="egms-dashboard-kpi-link">
          {body}
        </Link>
      </Card>
    );
  }

  return (
    <Card variant="outlined" padding="md">
      {body}
    </Card>
  );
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
    <div className="mehbub-widget-grid">
      {row.map((metric, index) => (
        <KpiCard key={metric.key} locale={locale} metric={metric} toneIndex={index} />
      ))}
    </div>
  );
}
