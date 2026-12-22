import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { DeviceMonitorLiveRefresh } from "@/features/devices/components/DeviceMonitorLiveRefresh";
import { PhysicalProfilePendingPanel } from "@/features/devices/components/PhysicalProfilePendingPanel";
import { OpenFactoryDeviceForm } from "@/features/devices/forms/OpenFactoryDeviceForm";
import { RegisterPrinterForm } from "@/features/devices/forms/RegisterPrinterForm";
import { ReclassifyPrinterForm } from "@/features/devices/forms/ReclassifyPrinterForm";
import {
  deviceMonitorPresenceFacetOptions,
  deviceMonitorTypeFacetOptions,
  type DevicesListUrlQuery,
} from "@/features/devices/list-query";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { SectionFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import {
  deviceHasOpenPull,
  activeDevicePull,
  pullJobStatusLabel,
} from "@/features/devices/monitor-pull";
import { monitorCodesInProgress } from "@/features/devices/monitor-print";
import {
  isMonitorPrinter,
  isStoredLifecycleStatus,
  shortEntityId,
} from "@/features/devices/monitor-device";
import type { DeviceMonitorRow, Facility } from "@/lib/api/types";
import type { QueryResult } from "@/lib/query";

export type DevicesListGridModel = {
  rows: DeviceMonitorRow[];
  routeMissing: boolean;
  canManage: boolean;
  facilities: QueryResult<Facility[]>;
  listQuery: DevicesListUrlQuery;
  serverPagination?: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

export function DevicesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: DevicesListGridModel;
}) {
  const {
    rows: devices,
    routeMissing,
    canManage,
    facilities,
    listQuery,
    serverPagination,
  } = model;
  const facilityFilter = listQuery.facilityId;
  const type = listQuery.type;
  const presence = listQuery.presence;

  const facilityOptions = (facilities.ok ? facilities.data : []).map((facility) => ({
    value: facility.id,
    label: facility.nameEn || facility.nameAm || facility.id,
    searchText: [facility.nameEn, facility.nameAm, facility.id]
      .filter(Boolean)
      .join(" "),
  }));

  const hasFilters = Boolean(facilityFilter || type || presence);

  return (
    <>
      {!routeMissing ? <DeviceMonitorLiveRefresh locale={locale} /> : null}
      {routeMissing ? (
        <div
          className="mb-4 max-w-3xl rounded-[var(--radius-card)] border border-hairline bg-warning-soft px-4 py-3 text-sm leading-relaxed text-ink"
          role="alert"
        >
          <p>{t(locale, "ops.devicesMonitorRouteMissing")}</p>
          {canManage ? (
            <div className="mt-4 grid gap-4">
              <OpenFactoryDeviceForm locale={locale} />
            </div>
          ) : null}
        </div>
      ) : null}
      {!facilities.ok ? (
        <SectionFailure locale={locale} error={facilities.error} />
      ) : null}
      <DataGrid
        locale={locale}
        features={SERVER_LIST_GRID_FEATURES}
        viewHref="/devices/{id}"
        exportFilename="egms-device-monitor"
        serverPagination={serverPagination}
        initialPageSize={listQuery.pageSize}
        toolbar={
          routeMissing ? undefined : (
            <ServerListToolbar
              locale={locale}
              facets={[
                {
                  param: "facilityId",
                  value: facilityFilter ?? "",
                  options: facilityOptions,
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "common.facility"),
                },
                {
                  param: "type",
                  value: type ?? "",
                  options: deviceMonitorTypeFacetOptions(),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "ops.deviceType"),
                },
                {
                  param: "presence",
                  value: presence ?? "",
                  options: deviceMonitorPresenceFacetOptions(locale),
                  placeholder: t(locale, "grid.allValues"),
                  ariaLabel: t(locale, "ops.presence"),
                },
              ]}
            />
          )
        }
        create={
          canManage && facilities.ok && !routeMissing
            ? {
                label: t(locale, "ops.registerPrinter"),
                title: t(locale, "ops.registerPrinter"),
                description: t(locale, "ops.registerPrinterHint"),
                form: (
                  <RegisterPrinterForm locale={locale} facilities={facilities.data} />
                ),
              }
            : undefined
        }
        edit={
          canManage && !routeMissing
            ? {
                title: t(locale, "ops.reclassify"),
                description: t(locale, "ops.reclassifyHint"),
                forms: Object.fromEntries(
                  devices
                    .filter(
                      (item) =>
                        item.type === "PRINTER" ||
                        item.printerClass === "LINE" ||
                        item.printerClass === "HANDHELD",
                    )
                    .map((item) => [
                      item.id,
                      <ReclassifyPrinterForm
                        key={item.id}
                        locale={locale}
                        deviceId={item.id}
                        printerClass={
                          item.printerClass ??
                          (item.type === "PRINTER" ? "LINE" : undefined)
                        }
                      />,
                    ]),
                ),
              }
            : undefined
        }
        rowIds={devices.map((item, index) => item.id ?? `row-${index}`)}
        columns={[
          { id: "deviceCode", label: t(locale, "ops.deviceCode") },
          { id: "organization", label: t(locale, "common.organization") },
          { id: "facility", label: t(locale, "common.facility") },
          { id: "type", label: t(locale, "ops.deviceType") },
          { id: "presence", label: t(locale, "ops.presence") },
          { id: "status", label: t(locale, "common.status") },
          { id: "printPull", label: t(locale, "devicesDetail.printPullStatus") },
          { id: "lastSeenAt", label: t(locale, "ops.lastSeenAt") },
        ]}
        empty={
          routeMissing
            ? t(locale, "ops.devicesMonitorRouteMissing")
            : hasFilters
              ? t(locale, "grid.noResults")
              : t(locale, "ops.emptyMonitorDevices")
        }
        rows={devices.map((item) => [
          <span key={`${item.id}-c`} className="font-mono">
            {item.deviceCode ?? shortEntityId(item.id)}
          </span>,
          item.organization ? (
            <BilingualName
              key={`${item.id}-o`}
              en={item.organization.legalNameEn ?? item.organization.organizationCode}
              am={item.organization.legalNameAm}
              locale={locale}
            />
          ) : (
            "—"
          ),
          item.facility ? (
            <BilingualName
              key={`${item.id}-f`}
              en={item.facility.nameEn ?? ""}
              am={item.facility.nameAm}
              locale={locale}
            />
          ) : (
            "—"
          ),
          item.type ?? item.printerClass ?? "—",
          item.presence ? (
            <StatusBadge key={`${item.id}-p`} status={item.presence} locale={locale} />
          ) : (
            "—"
          ),
          isStoredLifecycleStatus(item.status) ? (
            <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />
          ) : (
            <span key={`${item.id}-s`} className="text-muted text-sm">
              {item.status ?? "—"}
            </span>
          ),
          isMonitorPrinter(item) ? (
            <span key={`${item.id}-pull`} className="text-sm">
              {deviceHasOpenPull(item)
                ? pullJobStatusLabel(locale, activeDevicePull(item.print)?.status)
                : (() => {
                    const inProgress = monitorCodesInProgress(item.print);
                    if (inProgress == null) return "—";
                    if (inProgress > 0) return t(locale, "ops.printInProgress");
                    return t(locale, "devicesDetail.printPullIdle");
                  })()}
            </span>
          ) : (
            <span key={`${item.id}-pull`} className="text-sm text-ink-soft">
              —
            </span>
          ),
          <span key={`${item.id}-l`} className="text-sm">
            {formatDate(item.lastSeenAt ?? undefined, locale)}
          </span>,
        ])}
      />
      {canManage ? <PhysicalProfilePendingPanel locale={locale} /> : null}
    </>
  );
}
