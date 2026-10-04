import { AnalyticsTrendPanel } from "@/components/analytics/AnalyticsTrendPanel";
import { DashboardSection } from "@/components/overview/DashboardSection";
import type { AnalyticsTrend } from "@/lib/api/types";
import { analyticsMetricLabel } from "@/lib/analytics-labels";
import { t, type Locale } from "@/lib/i18n";

export function OverviewTrendCharts({
  locale,
  trends,
  titleKey = "overview.trendsTitle",
  descriptionKey = "overview.trendsDescription",
}: {
  locale: Locale;
  trends: AnalyticsTrend[];
  titleKey?: Parameters<typeof t>[1];
  descriptionKey?: Parameters<typeof t>[1];
}) {
  if (trends.length === 0) return null;

  return (
    <section className="card dashboard-section-card p-5 sm:p-6">
      <DashboardSection
        title={t(locale, titleKey)}
        description={t(locale, descriptionKey)}
      />
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {trends.map((trend) => (
          <AnalyticsTrendPanel
            key={trend.metricCode}
            locale={locale}
            trend={trend}
            metricLabel={analyticsMetricLabel(locale, trend.metricCode)}
          />
        ))}
      </div>
    </section>
  );
}
