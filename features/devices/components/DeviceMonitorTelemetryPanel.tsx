import type { DeviceMonitorRow } from "@/lib/api/types";
import { NavIcon } from "@/components/layout/NavIcon";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DeviceMonitorTelemetryPanel({
  locale,
  row,
  isPrinter,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
  isPrinter: boolean;
}) {
  const telemetry = row.telemetry;
  const hasLive =
    telemetry?.reportedState != null ||
    telemetry?.errorCode != null ||
    telemetry?.errorMessage != null ||
    telemetry?.reportedAt != null ||
    (isPrinter && telemetry?.consumablePercent != null) ||
    (isPrinter && telemetry?.deviceQueueDepth != null);

  return (
    <DetailPanel
      title={t(locale, "ops.monitorTelemetry")}
      description={t(locale, "devicesDetail.telemetryHint")}
      tabLabel={t(locale, "devicesDetail.tabHealth")}
      tabIcon="report"
      icon={<NavIcon name="report" />}
    >
      {!hasLive ? (
        <p className="mb-4 text-sm text-ink-soft">{t(locale, "devicesDetail.telemetryEmpty")}</p>
      ) : null}
      <DetailFieldGrid>
        <DetailField
          icon="line"
          label={t(locale, "ops.reportedState")}
          value={telemetry?.reportedState ?? "—"}
        />
        {isPrinter ? (
          <>
            <DetailField
              icon="report"
              label={t(locale, "ops.consumablePercent")}
              value={
                telemetry?.consumablePercent != null ? `${telemetry.consumablePercent}%` : "—"
              }
            />
            <DetailField
              icon="inventory"
              label={t(locale, "ops.deviceQueueDepth")}
              value={
                telemetry?.deviceQueueDepth != null
                  ? String(telemetry.deviceQueueDepth)
                  : "—"
              }
            />
          </>
        ) : null}
        <DetailField
          icon="audit"
          label={t(locale, "ops.errorCode")}
          value={telemetry?.errorCode ?? "—"}
          mono
        />
        <DetailField
          icon="mail"
          label={t(locale, "common.error")}
          value={telemetry?.errorMessage ?? "—"}
        />
        <DetailField
          icon="audit"
          label={t(locale, "ops.reportedAt")}
          value={
            telemetry?.reportedAt
              ? formatDate(telemetry.reportedAt, locale)
              : "—"
          }
        />
      </DetailFieldGrid>
    </DetailPanel>
  );
}
