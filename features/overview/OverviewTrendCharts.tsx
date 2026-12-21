import { AnalyticsTrendPanel } from "@/components/analytics/AnalyticsTrendPanel";
import { Surface } from "@/components/ui/Card";
import { GridCol, PageGrid } from "@/components/ui/LayoutGrid";
import { DashboardSection } from "@/features/overview/DashboardSection";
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
    <Surface>
      <DashboardSection
        title={t(locale, titleKey)}
        description={t(locale, descriptionKey)}
      />
      <PageGrid gap="md" className="mt-5">
        {trends.map((trend) => (
          <GridCol key={trend.metricCode} span="full" lg={6}>
            <AnalyticsTrendPanel
              locale={locale}
              trend={trend}
              metricLabel={analyticsMetricLabel(locale, trend.metricCode)}
            />
          </GridCol>
        ))}
      </PageGrid>
    </Surface>
  );
}
