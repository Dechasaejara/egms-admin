import Link from "next/link";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { PrintPoolPullCountdown } from "@/features/operations/components/PrintPoolPullCountdown";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { isLinePullReady } from "@/lib/line-printers";
import { sumPrintInProgress } from "@/lib/line-print-activity";
import { t, type Locale } from "@/lib/i18n";

export function LineFactoryPrintPanel({
  locale,
  productionLineId,
  remainingPrintable,
  printers,
  pendingPullExpiresAt,
  pullActive,
}: {
  locale: Locale;
  productionLineId: string;
  remainingPrintable?: string | number | null;
  printers: DeviceMonitorRow[];
  pendingPullExpiresAt?: string | null;
  pullActive?: boolean;
}) {
  const inProgress = sumPrintInProgress(printers);

  return (
    <DetailPanel
      title={t(locale, "ops.factoryPrintConsole")}
      description={t(locale, "ops.lineFactoryPrintNavHint")}
      tabLabel={t(locale, "ops.factoryPrintConsole")}
      tabIcon="stamp"
    >
      <div className="mb-4 space-y-3">
      <DetailFieldGrid>
        <DetailField
          label={t(locale, "ops.remainingPrintable")}
          value={remainingPrintable != null ? String(remainingPrintable) : "—"}
        />
        <DetailField
          label={t(locale, "devicesDetail.printingNow")}
          value={String(inProgress)}
        />
        <DetailField
          label={t(locale, "ops.linePrinters")}
          value={String(printers.length)}
        />
      </DetailFieldGrid>
      {pullActive ? (
        <PrintPoolPullCountdown locale={locale} expiresAt={pendingPullExpiresAt} />
      ) : null}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href="/devices" className="ui-link">
          {t(locale, "ops.factoryMonitorLink")}
        </Link>
      </p>
      </div>
      {printers.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, "ops.noLinePrinters")}</p>
      ) : (
        <div className="table-scroll">
          <table className="ui-table">
            <thead>
              <tr>
                <th>{t(locale, "ops.deviceCode")}</th>
                <th>{t(locale, "ops.printerClass")}</th>
                <th>{t(locale, "ops.physicalProfile")}</th>
                <th>{t(locale, "ops.printPullGate")}</th>
              </tr>
            </thead>
            <tbody>
              {printers.map((row) => {
                const gate = isLinePullReady(row, productionLineId);
                const membership = row.productionLines?.find((line) => line.id === productionLineId);
                const profileStatus = membership?.physicalProfileStatus ?? "—";
                return (
                  <tr key={row.id}>
                    <td className="font-mono">
                      <Link href={`/devices/${row.id}`} className="ui-link">
                        {row.deviceCode ?? row.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td>{row.printerClass ?? row.type ?? "—"}</td>
                    <td>
                      {profileStatus !== "—" ? (
                        <StatusBadge status={profileStatus} locale={locale} />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {gate.ready ? (
                        <span className="text-sm text-ink">{t(locale, "ops.printPullReady")}</span>
                      ) : (
                        <span className="text-sm text-ink-soft">
                          {t(locale, gate.reasonKey ?? "ops.printGateProfile")}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </DetailPanel>
  );
}
