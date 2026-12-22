import type { DeviceMonitorRow } from "@/lib/api/types";
import { isMonitorPrinter } from "@/features/devices/monitor-device";
import {
  hasMonitorPrintBlock,
  monitorPrintBatches,
  monitorPrintCodes,
  monitorPrintRun,
} from "@/features/devices/monitor-print";
import { DetailField, DetailFieldGrid } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { t, type Locale } from "@/lib/i18n";

function count(value: number | undefined) {
  return value == null ? "0" : String(value);
}

function runRequestLabel(locale: Locale, request: string) {
  const upper = request.toUpperCase();
  if (["PENDING", "ACCEPTED", "EXPIRED", "SUPERSEDED"].includes(upper)) {
    return <StatusBadge status={upper} locale={locale} />;
  }
  return request;
}

/** Print counters, batches, and run state — embedded under the Printing tab. */
export function DeviceMonitorPrintStatsContent({
  locale,
  row,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
}) {
  if (!isMonitorPrinter(row)) return null;

  if (!hasMonitorPrintBlock(row.print)) {
    return (
      <p className="text-sm text-ink-soft">{t(locale, "devicesDetail.printStatsUnavailable")}</p>
    );
  }

  const codes = monitorPrintCodes(row.print);
  const batches = monitorPrintBatches(row.print);
  const run = monitorPrintRun(row.print);

  return (
    <div className="flex flex-col gap-6">
      <DetailFieldGrid>
        <DetailField label={t(locale, "ops.printAcceptedToday")} value={count(codes?.acceptedToday)} />
        <DetailField
          label={t(locale, "devicesDetail.printAcceptedAllTime")}
          value={count(codes?.acceptedAllTime)}
        />
        <DetailField label={t(locale, "ops.rejected")} value={count(codes?.rejected)} />
        <DetailField
          label={t(locale, "devicesDetail.printReturnedToPool")}
          value={count(codes?.returnedToPool)}
        />
        <DetailField label={t(locale, "devicesDetail.printingNow")} value={count(codes?.inProgress)} />
        <DetailField label={t(locale, "devicesDetail.waitingOnLine")} value={count(codes?.lineQueue)} />
      </DetailFieldGrid>
      <div className="flex flex-col gap-3">
        <h4 className="text-sm font-medium text-ink">{t(locale, "devicesDetail.printBatchesTitle")}</h4>
        <p className="text-sm text-ink-soft">{t(locale, "devicesDetail.printBatchesHint")}</p>
        <DetailFieldGrid>
          <DetailField
            label={t(locale, "devicesDetail.batchesTimedOut")}
            value={count(batches?.timedOut)}
          />
        </DetailFieldGrid>
      </div>
      {run?.active != null || run?.request != null ? (
        <div className="flex flex-col gap-3">
          <h4 className="text-sm font-medium text-ink">{t(locale, "devicesDetail.printRunTitle")}</h4>
          <DetailFieldGrid>
            {run?.active != null ? (
              <DetailField
                label={t(locale, "devicesDetail.printRunActive")}
                value={
                  run.active
                    ? t(locale, "devicesDetail.printRunOn")
                    : t(locale, "devicesDetail.printRunOff")
                }
              />
            ) : null}
            {run?.request != null ? (
              <DetailField
                label={t(locale, "devicesDetail.printRunRequest")}
                value={runRequestLabel(locale, run.request)}
              />
            ) : null}
          </DetailFieldGrid>
        </div>
      ) : null}
    </div>
  );
}
