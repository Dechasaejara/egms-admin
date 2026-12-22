import Link from "next/link";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { NavIcon } from "@/components/layout/NavIcon";
import { PullExpiryCell } from "@/features/devices/components/PullExpiryCell";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import {
  activeDevicePull,
  deviceHasOpenPull,
  pullJobStatusLabel,
} from "@/features/devices/monitor-pull";
import { isStoredLifecycleStatus } from "@/features/devices/monitor-device";

export function DeviceMonitorOverviewPanel({
  locale,
  row,
  isPrinter,
  printConfirmationRequired,
  offlineAfterSeconds,
  printedTodayTimeZone,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
  isPrinter: boolean;
  printConfirmationRequired: boolean;
  offlineAfterSeconds?: number | null;
  printedTodayTimeZone?: string | null;
}) {
  const activePull = isPrinter ? activeDevicePull(row.print) : null;
  const openPull = isPrinter && deviceHasOpenPull(row);
  const orgId = row.organization?.id;
  const facilityId = row.facility?.id;

  return (
    <DetailPanel
      title={t(locale, "devicesDetail.overviewTitle")}
      description={t(locale, "devicesDetail.overviewHint")}
      tabLabel={t(locale, "devicesDetail.tabOverview")}
      tabIcon="overview"
      icon={<NavIcon name="overview" />}
    >
      <DetailFieldGrid>
        <DetailField label={t(locale, "ops.deviceCode")} value={row.deviceCode} mono />
        <DetailField
          label={t(locale, "ops.deviceType")}
          value={row.type ?? row.printerClass ?? "—"}
        />
        <DetailField
          label={t(locale, "ops.presence")}
          value={
            row.presence ? <StatusBadge status={row.presence} locale={locale} /> : "—"
          }
        />
        <DetailField
          label={t(locale, "devicesDetail.lifecycleStatus")}
          value={
            row.status ? (
              isStoredLifecycleStatus(row.status) ? (
                <StatusBadge status={row.status} locale={locale} />
              ) : (
                row.status
              )
            ) : (
              "—"
            )
          }
        />
        <DetailField
          label={t(locale, "ops.lastSeenAt")}
          value={formatDate(row.lastSeenAt ?? undefined, locale)}
        />
        {row.organization ? (
          <DetailField
            label={t(locale, "common.organization")}
            value={
              orgId ? (
                <Link href={`/organizations/${orgId}`} className="ui-link">
                  {row.organization.legalNameEn ?? row.organization.organizationCode ?? orgId}
                </Link>
              ) : (
                row.organization.organizationCode ?? "—"
              )
            }
          />
        ) : null}
        {row.facility ? (
          <DetailField
            label={t(locale, "common.facility")}
            value={
              facilityId ? (
                <Link href={`/facilities/${facilityId}`} className="ui-link">
                  {row.facility.nameEn ?? facilityId}
                </Link>
              ) : (
                row.facility.nameEn ?? "—"
              )
            }
          />
        ) : null}
        {isPrinter ? (
          <DetailField
            label={t(locale, "ops.printConfirmationRequired")}
            value={
              printConfirmationRequired
                ? t(locale, "ops.printConfirmationOn")
                : t(locale, "ops.printConfirmationOff")
            }
          />
        ) : null}
        {isPrinter ? (
          <>
            <DetailField
              label={t(locale, "devicesDetail.printPullStatus")}
              value={
                openPull
                  ? pullJobStatusLabel(locale, activePull?.status)
                  : t(locale, "devicesDetail.printPullIdle")
              }
            />
            {activePull?.expiresAt && typeof activePull.expiresAt === "string" ? (
              <DetailField
                label={t(locale, "ops.expiresAt")}
                value={
                  <PullExpiryCell
                    locale={locale}
                    status={activePull.status}
                    expiresAt={activePull.expiresAt}
                    formattedExpires={formatDate(activePull.expiresAt, locale)}
                  />
                }
              />
            ) : null}
          </>
        ) : null}
      </DetailFieldGrid>
      {offlineAfterSeconds != null || printedTodayTimeZone ? (
        <p className="mt-4 text-sm text-ink-soft">
          {offlineAfterSeconds != null
            ? t(locale, "ops.monitorOfflineThreshold", { seconds: offlineAfterSeconds })
            : null}
          {offlineAfterSeconds != null && printedTodayTimeZone ? " · " : null}
          {printedTodayTimeZone
            ? t(locale, "ops.monitorPrintedTodayTz", { tz: printedTodayTimeZone })
            : null}
        </p>
      ) : null}
    </DetailPanel>
  );
}
