import Link from "next/link";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { PullExpiryCell } from "@/features/devices/components/PullExpiryCell";
import { isMonitorPrinter } from "@/features/devices/monitor-device";
import { monitorRecentPulls } from "@/features/devices/monitor-print";
import {
  pullJobMetric,
  pullJobStatusLabel,
  pullRowStampIds,
  recentPullRows,
} from "@/features/devices/monitor-pull";
import { NavIcon } from "@/components/layout/NavIcon";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function DeviceMonitorRecentPullsPanel({
  locale,
  row,
  embedded = false,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
  /** When true, table only (no tab — used inside Printing). */
  embedded?: boolean;
}) {
  if (!isMonitorPrinter(row)) return null;

  const pulls = recentPullRows(monitorRecentPulls(row.print));

  const table = (
    <>
      {pulls.length === 0 ? (
        <p className="text-sm text-ink-soft">{t(locale, "devicesDetail.noRecentPulls")}</p>
      ) : (
        <div className="table-scroll">
          <table className="ui-table">
            <thead>
              <tr>
                <th>{t(locale, "inventory.stampId")}</th>
                <th>{t(locale, "devicesDetail.printPullStatus")}</th>
                <th>{t(locale, "ops.pulledPending")}</th>
                <th>{t(locale, "ops.accepted")}</th>
                <th>{t(locale, "ops.rejected")}</th>
                <th>{t(locale, "devicesDetail.printReturnedToPool")}</th>
                <th>{t(locale, "ops.pulledAt")}</th>
                <th>{t(locale, "ops.expiresAt")}</th>
                <th>{t(locale, "devicesDetail.pullCompletedAt")}</th>
              </tr>
            </thead>
            <tbody>
              {pulls.map((pull, index) => {
                const stampIds = pullRowStampIds(pull);
                return (
                <tr key={String(pull.id ?? stampIds[0] ?? index)}>
                  <td className="font-mono text-xs">
                    {stampIds.length === 0 ? (
                      "—"
                    ) : (
                      <span className="inline-flex flex-wrap gap-x-2 gap-y-1">
                        {stampIds.map((stampId) => (
                          <Link
                            key={stampId}
                            href={`/inventory/${stampId}`}
                            className="ui-link"
                          >
                            {stampId}
                          </Link>
                        ))}
                      </span>
                    )}
                  </td>
                  <td>{pullJobStatusLabel(locale, pull.status)}</td>
                  <td>{pullJobMetric(pull.pending)}</td>
                  <td>{pullJobMetric(pull.accepted)}</td>
                  <td>{pullJobMetric(pull.rejected)}</td>
                  <td>{pullJobMetric(pull.returnedToPool)}</td>
                  <td>
                    {formatDate(
                      typeof pull.pulledAt === "string" ? pull.pulledAt : undefined,
                      locale,
                    )}
                  </td>
                  <td>
                    <PullExpiryCell
                      locale={locale}
                      status={pull.status}
                      expiresAt={
                        typeof pull.expiresAt === "string" ? pull.expiresAt : undefined
                      }
                      formattedExpires={formatDate(
                        typeof pull.expiresAt === "string" ? pull.expiresAt : undefined,
                        locale,
                      )}
                    />
                  </td>
                  <td>
                    {formatDate(
                      typeof pull.completedAt === "string" ? pull.completedAt : undefined,
                      locale,
                    )}
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  if (embedded) return table;

  return (
    <DetailPanel
      title={t(locale, "ops.recentPulls")}
      description={t(locale, "devicesDetail.recentPullsHint")}
      tabLabel={t(locale, "devicesDetail.tabPulls")}
      tabIcon="inventory"
      icon={<NavIcon name="inventory" />}
    >
      {table}
    </DetailPanel>
  );
}
