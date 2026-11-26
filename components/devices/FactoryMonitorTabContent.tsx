import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { DeviceMonitorLiveRefresh } from "@/components/ops/DeviceMonitorLiveRefresh";
import { listDeviceMonitorPage } from "@/lib/api/device-monitor";
import { coerceMonitorRow } from "@/lib/monitor-normalize";
import { listAllFacilities } from "@/lib/platform-lists";
import { PhysicalProfilePendingPanel } from "@/components/ops/PhysicalProfilePendingPanel";
import { OpenFactoryDeviceForm } from "@/components/forms/OpenFactoryDeviceForm";
import { RegisterPrinterForm } from "@/components/forms/RegisterPrinterForm";
import { ReclassifyPrinterForm } from "@/components/forms/ReclassifyPrinterForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { SectionFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/lib/format";
import { canRegisterFactoryDevice } from "@/lib/auth/permissions";
import {
  deviceMonitorPresenceFacetOptions,
  deviceMonitorTypeFacetOptions,
  parseDeviceMonitorListPresence,
  parseDeviceMonitorListType,
} from "@/lib/device-monitor-list";
import { t, type Locale } from "@/lib/i18n";
import { parseListPagination, toServerPagination } from "@/lib/list-pagination";
import {
  deviceHasOpenPull,
  activeDevicePull,
  pullJobStatusLabel,
} from "@/lib/monitor-pull";
import { monitorCodesInProgress } from "@/lib/monitor-print";
import { isMonitorPrinter, isStoredLifecycleStatus, shortEntityId } from "@/lib/monitor-device";
import { query } from "@/lib/query";
import type { AuthUser } from "@/lib/api/types";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";

export async function FactoryMonitorTabContent({
  locale,
  user,
  organizationId,
  paginationParams,
  facilityId,
  type: typeParam,
  presence: presenceParam,
}: {
  locale: Locale;
  user: AuthUser;
  organizationId: string | undefined;
  paginationParams: { page?: string; pageSize?: string };
  facilityId?: string;
  type?: string;
  presence?: string;
}) {
  const canManage = canRegisterFactoryDevice(user);
  const pagination = parseListPagination(paginationParams);
  const type = parseDeviceMonitorListType(typeParam);
  const presence = parseDeviceMonitorListPresence(presenceParam);
  const facilityFilter = facilityId?.trim() || undefined;

  const [facilities, monitorResult] = await Promise.all([
    query((token) =>
      listAllFacilities(token, { organizationId: organizationId ?? undefined }),
    ),
    query(async (token) => {
      try {
        return await listDeviceMonitorPage(token, {
          page: pagination.page,
          limit: pagination.pageSize,
          sortBy: "lastSeenAt",
          sortOrder: "desc",
          organizationId: organizationId ?? undefined,
          facilityId: facilityFilter,
          type,
          presence,
        });
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 405)
        ) {
          return { routeMissing: true as const };
        }
        throw error;
      }
    }),
  ]);

  if (!monitorResult.ok) {
    return <SectionFailure locale={locale} error={monitorResult.error} />;
  }

  const monitorPayload = monitorResult.data;
  const routeMissing =
    "routeMissing" in monitorPayload && monitorPayload.routeMissing === true;
  const devices: DeviceMonitorRow[] =
    routeMissing || !("data" in monitorPayload)
      ? []
      : monitorPayload.data.map((item, index) =>
          coerceMonitorRow(
            item,
            item.id ??
              (item as DeviceMonitorRow & { deviceId?: string }).deviceId ??
              `row-${index}`,
          ),
        );
  const serverPagination =
    routeMissing || !("pageInfo" in monitorPayload)
      ? undefined
      : toServerPagination(monitorPayload.pageInfo, pagination.pageSize);

  const facilityOptions = (facilities.ok ? facilities.data : []).map((facility) => ({
    value: facility.id,
    label: facility.nameEn || facility.nameAm || facility.id,
    searchText: [facility.nameEn, facility.nameAm, facility.id].filter(Boolean).join(" "),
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
        initialPageSize={pagination.pageSize}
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
                form: <RegisterPrinterForm locale={locale} facilities={facilities.data} />,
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
                          item.printerClass ?? (item.type === "PRINTER" ? "LINE" : undefined)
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
