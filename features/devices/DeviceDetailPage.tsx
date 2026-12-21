import "server-only";

import { NavIcon } from "@/components/layout/NavIcon";
import { DeviceMonitorLiveRefresh } from "@/components/ops/DeviceMonitorLiveRefresh";
import { DeviceMonitorOverviewPanel } from "@/components/ops/DeviceMonitorOverviewPanel";
import { DeviceMonitorPrintingPanel } from "@/components/ops/DeviceMonitorPrintingPanel";
import { DeviceMonitorProductionLinesPanel } from "@/components/ops/DeviceMonitorProductionLinesPanel";
import { DeviceMonitorTelemetryPanel } from "@/components/ops/DeviceMonitorTelemetryPanel";
import {
  revokeDeviceAction,
  rotateDeviceKeyAction,
  suspendDeviceAction,
} from "@/features/devices/actions";
import { getDeviceMonitorForFeature } from "@/features/devices/api";
import { PrintConfirmationForm } from "@/features/devices/forms/PrintConfirmationForm";
import { PrinterRunControlForm } from "@/features/devices/forms/PrinterRunControlForm";
import { ReclassifyPrinterForm } from "@/features/devices/forms/ReclassifyPrinterForm";
import { DetailLayout } from "@/components/ui/DetailLayout";
import { LifecycleAside } from "@/components/ui/LifecycleAside";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import {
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
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";
import type { AuthUser, DeviceMonitorListMeta, DeviceMonitorRow } from "@/lib/api/types";

type MonitorDetail = DeviceMonitorRow & DeviceMonitorListMeta;

type DeviceDetailModel = {
  row: MonitorDetail;
};

async function loadDeviceDetailModel(
  actor: AuthUser,
  id: string,
): Promise<FeatureResult<DeviceDetailModel>> {
  if (!canReadDeviceMonitor(actor)) return { kind: "forbidden" };

  const monitorResult = await queryRecord((token) =>
    getDeviceMonitorForFeature(token, id),
  );
  if (!monitorResult.ok) {
    return { kind: "error", error: monitorResult.error };
  }

  return {
    kind: "ok",
    data: { row: monitorResult.data as MonitorDetail },
  };
}

export async function DeviceDetailPage({
  locale,
  actor,
  deviceId,
}: {
  locale: Locale;
  actor: AuthUser;
  deviceId: string;
}) {
  const model = await loadDeviceDetailModel(actor, deviceId);
  if (model.kind === "forbidden") return <ForbiddenState locale={locale} />;
  if (model.kind === "error") {
    return <PageFailure locale={locale} error={model.error} />;
  }

  const row = model.data.row;
  const canManage = canRegisterFactoryDevice(actor);
  const canSetPrintConfirmation = hasAdminSystem(actor);
  const canManageLifecycle = canManageFactoryMonitorLifecycle(actor);
  const isPrinter = isMonitorPrinter(row);
  const canRunControls = isPrinter && canShowPrinterRunControls(actor, row);
  const printConfirmationRequired = row.printConfirmationRequired !== false;
  const printerClass = row.printerClass ?? (row.type === "PRINTER" ? "LINE" : undefined);
  const title = monitorDeviceLabel(row, deviceId);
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
                <MutationForm
                  action={suspendDeviceAction.bind(null, row.id, "factory")}
                  locale={locale}
                >
                  <SubmitButton locale={locale} variant="secondary">
                    {t(locale, "ops.suspend")}
                  </SubmitButton>
                </MutationForm>
                <MutationForm
                  action={revokeDeviceAction.bind(null, row.id, "factory")}
                  locale={locale}
                >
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
