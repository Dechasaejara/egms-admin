import "server-only";

import Link from "next/link";
import { DeviceMonitorLiveRefresh } from "@/features/devices/components/DeviceMonitorLiveRefresh";
import { DeviceMonitorOverviewPanel } from "@/features/devices/components/DeviceMonitorOverviewPanel";
import { DeviceMonitorPrintingPanel } from "@/features/devices/components/DeviceMonitorPrintingPanel";
import { DeviceMonitorProductionLinesPanel } from "@/features/devices/components/DeviceMonitorProductionLinesPanel";
import { DeviceMonitorTelemetryPanel } from "@/features/devices/components/DeviceMonitorTelemetryPanel";
import {
  revokeDeviceAction,
  rotateDeviceKeyAction,
  suspendDeviceAction,
} from "@/features/devices/actions";
import { getDeviceMonitorForFeature } from "@/features/devices/api";
import { PrintConfirmationForm } from "@/features/devices/forms/PrintConfirmationForm";
import { PrinterRunControlForm } from "@/features/devices/forms/PrinterRunControlForm";
import { ReclassifyPrinterForm } from "@/features/devices/forms/ReclassifyPrinterForm";
import {
  DetailBreadcrumbBar,
  DetailHeroCard,
  DetailLifecyclePanel,
  DetailOverviewSplit,
} from "@/components/ds-next";
import { DetailLayout, DetailPanel } from "@/components/ui/DetailLayout";
import { MutationForm, SubmitButton } from "@/components/ui/MutationForm";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ForbiddenState, PageFailure } from "@/components/ui/QueryState";
import type { AuthUser, DeviceMonitorListMeta, DeviceMonitorRow } from "@/lib/api/types";
import {
  canReadDeviceMonitor,
  canRegisterFactoryDevice,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import { formatDate, titleCase } from "@/lib/format";
import {
  canManageFactoryMonitorLifecycle,
  canShowPrinterRunControls,
  isMonitorPrinter,
  isStoredLifecycleStatus,
  monitorDeviceHeaderStatus,
  monitorDeviceLabel,
} from "@/features/devices/monitor-device";
import { t, type Locale } from "@/lib/i18n";
import { queryRecord, type FeatureResult } from "@/lib/query";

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
  const entityCode = row.deviceCode ?? deviceId.slice(0, 8);
  const headerStatus = monitorDeviceHeaderStatus(row);
  const storedLifecycle =
    row.status && isStoredLifecycleStatus(row.status) && row.status !== headerStatus
      ? row.status
      : undefined;
  const orgId = row.organization?.id;
  const facilityId = row.facility?.id;
  const lifecycleHint = isPrinter
    ? t(locale, "devicesDetail.printerLifecycleHint")
    : t(locale, "devicesDetail.fleetActionsHint");

  return (
    <>
      <DetailBreadcrumbBar
        backHref="/devices"
        parentLabel={t(locale, "ops.devicesTitle")}
        currentLabel={title}
        entityCode={entityCode}
        ariaLabel={t(locale, "common.breadcrumb")}
      />

      <DetailHeroCard
        locale={locale}
        icon={isPrinter ? "stamp" : "line"}
        ariaLabel={t(locale, "common.entitySummary")}
        title={title}
        subtitle={t(locale, "devicesDetail.headerSubtitle")}
        status={headerStatus}
        meta={[
          {
            id: "code",
            label: t(locale, "ops.deviceCode"),
            value: row.deviceCode,
            icon: "uid",
            mono: true,
          },
          {
            id: "type",
            label: t(locale, "ops.deviceType"),
            value: row.type ?? row.printerClass ?? undefined,
            icon: isPrinter ? "stamp" : "line",
          },
          {
            id: "presence",
            label: t(locale, "ops.presence"),
            value: row.presence ? (
              <StatusBadge status={row.presence} locale={locale} />
            ) : undefined,
            icon: "refresh",
          },
          {
            id: "org",
            label: t(locale, "common.organization"),
            value: row.organization
              ? orgId
                ? (
                    <Link href={`/organizations/${orgId}`} className="ui-link">
                      {row.organization.legalNameEn ??
                        row.organization.organizationCode ??
                        orgId}
                    </Link>
                  )
                : (row.organization.organizationCode ?? "—")
              : undefined,
            icon: "org",
          },
          {
            id: "facility",
            label: t(locale, "common.facility"),
            value: row.facility
              ? facilityId
                ? (
                    <Link href={`/facilities/${facilityId}`} className="ui-link">
                      {row.facility.nameEn ?? facilityId}
                    </Link>
                  )
                : (row.facility.nameEn ?? "—")
              : undefined,
            icon: "facility",
          },
          {
            id: "last-seen",
            label: t(locale, "ops.lastSeenAt"),
            value: formatDate(row.lastSeenAt ?? undefined, locale),
            icon: "calendar",
          },
        ]}
      />

      {storedLifecycle ? (
        <p className="px-page-x pb-2 text-sm text-ink-soft">
          {t(locale, "devicesDetail.lifecycleStatus")}:{" "}
          <StatusBadge status={storedLifecycle} locale={locale} />
        </p>
      ) : null}

      <DeviceMonitorLiveRefresh locale={locale} />

      <DetailLayout
        main={
          <>
            <DetailPanel
              id="device-overview"
              tabLabel={t(locale, "detail.overview")}
              tabIcon="overview"
            >
              <DetailOverviewSplit
                overview={
                  <DeviceMonitorOverviewPanel
                    locale={locale}
                    row={row}
                    isPrinter={isPrinter}
                    printConfirmationRequired={printConfirmationRequired}
                    offlineAfterSeconds={row.offlineAfterSeconds}
                    printedTodayTimeZone={row.printedTodayTimeZone}
                  />
                }
                lifecycle={
                  <DetailLifecyclePanel
                    locale={locale}
                    title={t(locale, "common.actions")}
                    description={lifecycleHint}
                    status={headerStatus ?? row.status}
                    statusMessage={
                      <>
                        {t(locale, "common.statusCurrently")}{" "}
                        <strong>{titleCase(headerStatus ?? row.status ?? "")}</strong>
                      </>
                    }
                  >
                    {canManageLifecycle ? (
                      <>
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
                      </>
                    ) : null}
                  </DetailLifecyclePanel>
                }
              />
            </DetailPanel>

            {isPrinter && canManage ? (
              <DetailPanel
                id="device-reclassify"
                title={t(locale, "ops.reclassify")}
                description={t(locale, "ops.reclassifyHint")}
                tabLabel={t(locale, "ops.reclassify")}
                tabIcon="edit"
              >
                <ReclassifyPrinterForm
                  locale={locale}
                  deviceId={row.id}
                  printerClass={printerClass}
                />
              </DetailPanel>
            ) : null}

            {isPrinter && canSetPrintConfirmation ? (
              <DetailPanel
                id="device-print-confirmation"
                title={t(locale, "ops.printConfirmationTitle")}
                description={t(locale, "ops.printConfirmationAsideHint")}
                tabLabel={t(locale, "ops.printConfirmationTitle")}
                tabIcon="shield"
              >
                <PrintConfirmationForm
                  locale={locale}
                  deviceId={row.id}
                  required={printConfirmationRequired}
                />
              </DetailPanel>
            ) : null}

            {canRunControls ? (
              <DetailPanel
                id="device-print-run"
                title={t(locale, "devicesDetail.printRunTitle")}
                description={t(locale, "devicesDetail.printRunAsideHint")}
                tabLabel={t(locale, "devicesDetail.printRunTitle")}
                tabIcon="stamp"
              >
                <PrinterRunControlForm
                  locale={locale}
                  deviceId={row.id}
                  canStart={!printConfirmationRequired}
                  canStop
                />
              </DetailPanel>
            ) : null}

            {isPrinter ? <DeviceMonitorPrintingPanel locale={locale} row={row} /> : null}
            {isPrinter ? (
              <DeviceMonitorTelemetryPanel locale={locale} row={row} isPrinter={isPrinter} />
            ) : null}
            {!isPrinter ? (
              <DeviceMonitorProductionLinesPanel locale={locale} row={row} />
            ) : null}
          </>
        }
      />
    </>
  );
}