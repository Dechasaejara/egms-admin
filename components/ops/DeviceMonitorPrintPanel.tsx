import type { DeviceMonitorPrintStats, DeviceMonitorRow } from "@/lib/api/types";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

function metric(value: number | undefined) {
  return value == null ? "—" : String(value);
}

function recentPullRows(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => (row && typeof row === "object" ? [row as Record<string, unknown>] : []));
}

export function DeviceMonitorPrintPanel({
  locale,
  row,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
}) {
  const print: DeviceMonitorPrintStats | undefined = row.print;
  const isPrinter =
    row.type === "PRINTER" || row.printerClass === "LINE" || row.printerClass === "HANDHELD";
  if (!isPrinter) return null;

  const telemetry = row.telemetry;
  const pulls = recentPullRows(print?.recentPulls);

  return (
    <>
      <DetailPanel
        title={t(locale, "ops.monitorPrintStats")}
        tabLabel={t(locale, "ops.monitorPrintStats")}
        tabIcon="line"
      >
        <DetailFieldGrid>
          <DetailField label={t(locale, "ops.printAcceptedToday")} value={metric(print?.acceptedToday)} />
          <DetailField
            label={t(locale, "ops.printAcceptedAllTime")}
            value={metric(print?.acceptedAllTime)}
          />
          <DetailField label={t(locale, "ops.printInProgress")} value={metric(print?.inProgress)} />
          <DetailField label={t(locale, "ops.printLineQueue")} value={metric(print?.lineQueue)} />
          <DetailField label={t(locale, "ops.rejected")} value={metric(print?.rejected)} />
          <DetailField label={t(locale, "ops.printFailed")} value={metric(print?.failed)} />
          <DetailField label={t(locale, "ops.printExpired")} value={metric(print?.expired)} />
        </DetailFieldGrid>
      </DetailPanel>
      {telemetry &&
      (telemetry.consumablePercent != null || telemetry.deviceQueueDepth != null) ? (
        <DetailPanel
          title={t(locale, "ops.monitorTelemetry")}
          tabLabel={t(locale, "ops.monitorTelemetry")}
          tabIcon="overview"
        >
          <DetailFieldGrid>
            {telemetry.consumablePercent != null ? (
              <DetailField
                label={t(locale, "ops.consumablePercent")}
                value={`${telemetry.consumablePercent}%`}
              />
            ) : null}
            {telemetry.deviceQueueDepth != null ? (
              <DetailField
                label={t(locale, "ops.deviceQueueDepth")}
                value={String(telemetry.deviceQueueDepth)}
              />
            ) : null}
            {telemetry.errorCode ? (
              <DetailField label={t(locale, "ops.errorCode")} value={telemetry.errorCode} mono />
            ) : null}
            {telemetry.errorMessage ? (
              <DetailField label={t(locale, "common.error")} value={telemetry.errorMessage} />
            ) : null}
          </DetailFieldGrid>
        </DetailPanel>
      ) : null}
      {pulls.length > 0 ? (
        <DetailPanel
          title={t(locale, "ops.recentPulls")}
          tabLabel={t(locale, "ops.recentPulls")}
          tabIcon="audit"
        >
          <div className="table-scroll mt-3">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>{t(locale, "common.status")}</th>
                  <th>{t(locale, "ops.pulledAt")}</th>
                  <th>{t(locale, "ops.expiresAt")}</th>
                </tr>
              </thead>
              <tbody>
                {pulls.map((pull, index) => (
                  <tr key={String(pull.id ?? index)}>
                    <td>{String(pull.status ?? "—")}</td>
                    <td>{formatDate(typeof pull.pulledAt === "string" ? pull.pulledAt : undefined, locale)}</td>
                    <td>{formatDate(typeof pull.expiresAt === "string" ? pull.expiresAt : undefined, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DetailPanel>
      ) : null}
    </>
  );
}
