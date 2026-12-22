"use client";

import {
  BarChart,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  DonutChart,
} from "@dechasaejara/react";
import { formatQty } from "@/lib/format";
import { statusLabel, t, type Locale } from "@/lib/i18n";
import type { OverviewStampStatusCount } from "@/features/overview/overview-stamp-dashboard-params";

export function OverviewStampStatusChart({
  locale,
  rows,
  selectedStatus,
  total,
}: {
  locale: Locale;
  rows: OverviewStampStatusCount[];
  selectedStatus?: string;
  total: number;
}) {
  const denominator = total > 0 ? total : 1;
  const data = rows
    .filter((row) => row.count > 0)
    .map((row) => ({
      status: row.status,
      label: statusLabel(locale, row.status),
      value: row.count,
      color:
        selectedStatus && row.status !== selectedStatus
          ? "color-mix(in srgb, var(--agency-color-muted) 55%, transparent)"
          : undefined,
    }));

  if (!data.length) {
    return (
      <p className="text-sm text-ink-soft">{t(locale, "overview.stampLiveEmpty")}</p>
    );
  }

  const donutData = data.slice(0, 8).map(({ label, value, color }) => ({
    label,
    value,
    color,
  }));
  const rankData = data.slice(0, 10).map(({ label, value, color }) => ({
    label,
    value,
    color,
  }));

  return (
    <div className="mehbub-dashboard-charts overview-stamp-charts">
      <Card variant="outlined" padding="md" className="mehbub-panel-grow">
        <CardHeader>
          <CardTitle>{t(locale, "overview.stampLiveMix")}</CardTitle>
          <CardDescription>{t(locale, "overview.stampLiveMixDesc")}</CardDescription>
        </CardHeader>
        <DonutChart
          data={donutData}
          size={168}
          thickness={22}
          centerLabel={t(locale, "overview.totalLabel")}
          centerValue={formatQty(total, locale)}
          ariaLabel={t(locale, "overview.stampLiveMix")}
          showLegend
        />
      </Card>

      <Card variant="outlined" padding="md" className="mehbub-panel-grow">
        <CardHeader>
          <CardTitle>{t(locale, "overview.stampLiveRank")}</CardTitle>
          <CardDescription>{t(locale, "overview.stampLiveRankDesc")}</CardDescription>
        </CardHeader>
        <BarChart
          data={rankData}
          orientation="horizontal"
          showValues
          ariaLabel={t(locale, "overview.stampLiveRank")}
        />
      </Card>
    </div>
  );
}
