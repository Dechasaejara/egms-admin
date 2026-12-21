import { notFound } from "next/navigation";
import { NavIcon } from "@/components/layout/NavIcon";
import { DeviceMonitorLiveRefresh } from "@/components/ops/DeviceMonitorLiveRefresh";
import { DeviceMonitorOverviewPanel } from "@/components/ops/DeviceMonitorOverviewPanel";
import { DeviceMonitorPrintingPanel } from "@/components/ops/DeviceMonitorPrintingPanel";
import { DeviceMonitorProductionLinesPanel } from "@/components/ops/DeviceMonitorProductionLinesPanel";
import { DeviceMonitorTelemetryPanel } from "@/components/ops/DeviceMonitorTelemetryPanel";
import { loadDeviceMonitorDetail } from "@/lib/api/device-monitor";
import { PrinterRunControlForm } from "@/components/forms/PrinterRunControlForm";
import { PrintConfirmationForm } from "@/components/forms/PrintConfirmationForm";
import { ReclassifyPrinterForm } from "@/components/forms/ReclassifyPrinterForm";
import { DetailLayout } from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
  canManageFactoryDevice,
  canReadDeviceMonitor,
  canRegisterFactoryDevice,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import {
  canManageFactoryMonitorLifecycle,
  canShowPrinterRunControls,
  isMonitorPrinter,
  isStoredLifecycleStatus,
  monitorDeviceHeaderStatus,
  monitorDeviceLabel,
} from "@/lib/monitor-device";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";
import {
  revokeDeviceAction,
  rotateDeviceKeyAction,
  suspendDeviceAction,
} from "@/lib/actions/operations";
import type { DeviceMonitorListMeta, DeviceMonitorRow } from "@/lib/api/types";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

type MonitorDetail = DeviceMonitorRow & DeviceMonitorListMeta;

export default async function FactoryDevicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, { locale, session }] = await Promise.all([
    params,
    loadPageBootstrap(),
  ]);
  const { user } = session;
  if (!canReadDeviceMonitor(user)) return <ForbiddenState locale={locale} />;

  const canManage = canRegisterFactoryDevice(user);
  const canSetPrintConfirmation = hasAdminSystem(user);
  const canManageLifecycle = canManageFactoryMonitorLifecycle(user);

  const monitorResult = await query((token) => loadDeviceMonitorDetail(token, id));
  if (!monitorResult.ok) {
    if (monitorResult.error.status === 404) notFound();
    return <PageFailure locale={locale} error={monitorResult.error} />;
  }

  const row = monitorResult.data as MonitorDetail;
  const isPrinter = isMonitorPrinter(row);
  const canRunControls = isPrinter && canShowPrinterRunControls(user, row);
  const printConfirmationRequired = row.printConfirmationRequired !== false;
  const printerClass = row.printerClass ?? (row.type === "PRINTER" ? "LINE" : undefined);
  const title = monitorDeviceLabel(row, id);
  const headerStatus = monitorDeviceHeaderStatus(row);
  const storedLifecycle =
    row.status && isStoredLifecycleStatus(row.status) && row.status !== headerStatus
      ? row.status
      : undefined;

  return (
    <>
      <PageHeader
        locale={locale}
        breadcrumbLabels={{ devices: t(locale, "ops.devicesTitle") }}
        title={title}
        status={headerStatus}
        icon={isPrinter ? "stamp" : "line"}
        meta={
          storedLifecycle ? (
            <StatusBadge status={storedLifecycle} locale={locale} />
          ) : undefined
        }
      />
      <DeviceMonitorLiveRefresh locale={locale} />
      <DetailLayout
        main={
          <>
            <DeviceMonitorOverviewPanel
              locale={locale}
              row={row}
              isPrinter={isPrinter}
              printConfirmationRequired={printConfirmationRequired}
              offlineAfterSeconds={row.offlineAfterSeconds}
              printedTodayTimeZone={row.printedTodayTimeZone}
            />
            {isPrinter ? <DeviceMonitorPrintingPanel locale={locale} row={row} /> : null}
            {isPrinter ? (
              <DeviceMonitorTelemetryPanel locale={locale} row={row} isPrinter={isPrinter} />
            ) : null}
            {!isPrinter ? (
              <DeviceMonitorProductionLinesPanel locale={locale} row={row} />
            ) : null}
          </>
        }
        aside={
          <>
            {isPrinter && canManage ? (
              <LifecycleAside
                locale={locale}
                title={t(locale, "ops.reclassify")}
                description={t(locale, "ops.reclassifyHint")}
                icon={<NavIcon name="edit" />}
              >
                <ReclassifyPrinterForm
                  locale={locale}
                  deviceId={row.id}
                  printerClass={printerClass}
                  aside
                />
              </LifecycleAside>
            ) : null}
            {isPrinter && canSetPrintConfirmation ? (
              <LifecycleAside
                locale={locale}
                title={t(locale, "ops.printConfirmationTitle")}
                description={t(locale, "ops.printConfirmationAsideHint")}
                icon={<NavIcon name="shield" />}
              >
                <PrintConfirmationForm
                  locale={locale}
                  deviceId={row.id}
                  required={printConfirmationRequired}
                  aside
                />
              </LifecycleAside>
            ) : null}
            {canRunControls ? (
              <LifecycleAside
                locale={locale}
                title={t(locale, "devicesDetail.printRunTitle")}
                description={t(locale, "devicesDetail.printRunAsideHint")}
                icon={<NavIcon name="stamp" />}
              >
                <PrinterRunControlForm
                  locale={locale}
                  deviceId={row.id}
                  aside
                  canStart={!printConfirmationRequired}
                  canStop
                />
              </LifecycleAside>
            ) : null}
            {canManageLifecycle ? (
              <LifecycleAside
                locale={locale}
                title={t(locale, "common.actions")}
                description={
                  isPrinter
                    ? t(locale, "devicesDetail.printerLifecycleHint")
                    : t(locale, "devicesDetail.fleetActionsHint")
                }
                icon={<NavIcon name="refresh" />}
              >
                {!isPrinter ? (
                  <MutationForm
                    action={rotateDeviceKeyAction.bind(null, row.id, "factory")}
                    locale={locale}
                  >
                    <SubmitButton locale={locale} variant="secondary">
                      {t(locale, "ops.rotateKey")}
                    </SubmitButton>
                  </MutationForm>
                ) : null}
                <MutationForm action={suspendDeviceAction.bind(null, row.id, "factory")} locale={locale}>
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.suspend")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm action={revokeDeviceAction.bind(null, row.id, "factory")} locale={locale}>
                  <SubmitButton locale={locale} variant="danger">
                    {t(locale, "ops.revoke")}
                  </SubmitButton>
                </MutationForm>
              </LifecycleAside>
            ) : null}
          </>
        }
      />
    </>
  );
}