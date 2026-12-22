import type { ReactNode } from "react";
import { Stack } from "@dechasaejara/react";
import { OverviewKpiSection } from "@/features/overview/OverviewKpiSection";
import { OverviewLowerSummary } from "@/features/overview/OverviewLowerSummary";
import { OverviewStampOperations } from "@/features/overview/OverviewStampOperations";
import type { OverviewLayoutModel } from "@/features/overview/overview-layout";
import type { Locale } from "@/lib/i18n";

export function OverviewCommandCenter({
  locale,
  layout,
  heroTrend,
}: {
  locale: Locale;
  layout: OverviewLayoutModel;
  heroTrend?: ReactNode;
}) {
  return (
    <Stack gap="lg" className="egms-overview-command">
      <OverviewKpiSection
        locale={locale}
        hero={layout.hero}
        miniMetrics={layout.miniMetrics}
      />

      <div className="egms-overview-analytics">
        <div className="egms-overview-analytics-main">
          {heroTrend ? (
            <div
              className="egms-overview-animate"
              style={{ ["--stagger" as string]: "250ms" }}
            >
              {heroTrend}
            </div>
          ) : null}
        </div>
        <div className="egms-overview-analytics-side">
          <OverviewStampOperations
            locale={locale}
            operations={layout.stampOperations}
            total={layout.stampOperationsTotal}
          />
        </div>
      </div>

      <OverviewLowerSummary locale={locale} layout={layout} />
    </Stack>
  );
}
