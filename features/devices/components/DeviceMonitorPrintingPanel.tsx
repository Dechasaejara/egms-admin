import type { ReactNode } from "react";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { isMonitorPrinter } from "@/features/devices/monitor-device";
import { NavIcon } from "@/components/layout/NavIcon";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { DeviceMonitorPrintStatsContent } from "@/features/devices/components/DeviceMonitorPrintStatsPanel";
import { DeviceMonitorProductionLinesPanel } from "@/features/devices/components/DeviceMonitorProductionLinesPanel";
import { DeviceMonitorRecentPullsPanel } from "@/features/devices/components/DeviceMonitorRecentPullsPanel";
import { t, type Locale } from "@/lib/i18n";

function MonitorSubsection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-line pt-6 first:border-t-0 first:pt-0">
      <h3 className="ui-section-title text-base">{title}</h3>
      {description ? <p className="ui-section-desc mb-4">{description}</p> : null}
      {children}
    </section>
  );
}

export function DeviceMonitorPrintingPanel({
  locale,
  row,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
}) {
  if (!isMonitorPrinter(row)) return null;

  return (
    <DetailPanel
      title={t(locale, "devicesDetail.tabPrinting")}
      description={t(locale, "devicesDetail.printingTabHint")}
      tabLabel={t(locale, "devicesDetail.tabPrinting")}
      tabIcon="stamp"
      icon={<NavIcon name="stamp" />}
    >
      <div className="flex flex-col gap-8">
        <MonitorSubsection
          title={t(locale, "devicesDetail.printCodesTitle")}
          description={t(locale, "devicesDetail.printCodesHint")}
        >
          <DeviceMonitorPrintStatsContent locale={locale} row={row} />
        </MonitorSubsection>
        <MonitorSubsection
          title={t(locale, "ops.recentPulls")}
          description={t(locale, "devicesDetail.recentPullsHint")}
        >
          <DeviceMonitorRecentPullsPanel locale={locale} row={row} embedded />
        </MonitorSubsection>
        {(row.productionLines?.length ?? 0) > 0 ? (
          <MonitorSubsection
            title={t(locale, "devicesDetail.productionLinesHeading")}
            description={t(locale, "devicesDetail.linesHint")}
          >
            <DeviceMonitorProductionLinesPanel locale={locale} row={row} embedded />
          </MonitorSubsection>
        ) : null}
      </div>
    </DetailPanel>
  );
}