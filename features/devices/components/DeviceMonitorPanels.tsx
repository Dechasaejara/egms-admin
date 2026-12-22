import Link from "next/link";
import type { DeviceMonitorRow } from "@/lib/api/types";
import type { ReactNode } from "react";
import { NavIcon } from "@/components/layout/NavIcon";
import { BilingualName } from "@/components/ui/Bilingual";
import { DetailField, DetailFieldGrid, DetailPanel } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PullExpiryCell } from "@/features/devices/components/PullExpiryCell";
import { isMonitorPrinter, isStoredLifecycleStatus, shortEntityId } from "@/features/devices/monitor-device";
import { hasMonitorPrintBlock, monitorPrintBatches, monitorPrintCodes, monitorPrintRun, monitorRecentPulls } from "@/features/devices/monitor-print";
import { activeDevicePull, deviceHasOpenPull, pullJobMetric, pullJobStatusLabel, pullRowStampIds, recentPullRows } from "@/features/devices/monitor-pull";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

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

export function DeviceMonitorProductionLinesPanel({
  locale,
  row,
  embedded = false,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
  embedded?: boolean;
}) {
  const lines = row.productionLines ?? [];
  if (lines.length === 0) return null;

  const table = (
    <div className="table-scroll mt-2">
        <table className="ui-table">
          <thead>
            <tr>
              <th>{t(locale, "common.name")}</th>
              <th>{t(locale, "ops.physicalProfile")}</th>
              <th>{t(locale, "ops.profileId")}</th>
              <th>{t(locale, "ops.printLineQueue")}</th>
              <th>{t(locale, "nav.lineOperations")}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={line.id ?? `line-${index}`}>
                <td>
                  <BilingualName
                    en={line.nameEn ?? shortEntityId(line.id)}
                    am={line.nameAm}
                    locale={locale}
                  />
                </td>
                <td>
                  {line.physicalProfileStatus ? (
                    <StatusBadge status={line.physicalProfileStatus} locale={locale} />
                  ) : (
                    "—"
                  )}
                </td>
                <td className="font-mono text-xs">
                  {line.physicalProfileId ?? line.profileId ?? "—"}
                </td>
                <td>{line.lineQueue != null ? String(line.lineQueue) : "—"}</td>
                <td>
                  {line.id && !line.id.startsWith("missing-line-") ? (
                    <Link href={`/operations/${line.id}`} className="ui-link text-sm">
                      {t(locale, "ops.factoryPrintConsole")}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
  );

  if (embedded) return table;

  return (
    <DetailPanel
      title={t(locale, "devicesDetail.tabLines")}
      description={t(locale, "devicesDetail.linesHint")}
      tabLabel={t(locale, "devicesDetail.tabLines")}
      tabIcon="facility"
      icon={<NavIcon name="facility" />}
    >
      {table}
    </DetailPanel>
  );
}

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