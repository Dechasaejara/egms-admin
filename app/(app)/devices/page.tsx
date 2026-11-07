import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { DeviceMonitorFilters } from "@/components/ops/DeviceMonitorFilters";
import { queryDeviceMonitorList } from "@/lib/api/device-monitor";
import { queryFactoryDevices } from "@/lib/api/factory-print";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAllFacilities } from "@/lib/platform-lists";
import { ApprovePhysicalProfileForm } from "@/components/forms/ApprovePhysicalProfileForm";
import { OpenFactoryDeviceForm } from "@/components/forms/OpenFactoryDeviceForm";
import { RegisterPrinterForm } from "@/components/forms/RegisterPrinterForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canApproveStamps,
  canReadDeviceMonitor,
  isPlatformAdmin,
  isTaxAuthority,
} from "@/lib/auth/permissions";
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { resolveOrganizationScope } from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import type { DeviceMonitorRow, FactoryDevice } from "@/lib/api/types";

type DeviceRow = DeviceMonitorRow | FactoryDevice;

function isMonitorRow(row: DeviceRow): row is DeviceMonitorRow {
  return "presence" in row || "type" in row;
}

function resolveDeviceFacility(
  item: DeviceRow,
  facilityById: Map<string, { nameEn?: string; nameAm?: string }>,
) {
  if (isMonitorRow(item)) {
    if (item.facility?.id) {
      return facilityById.get(item.facility.id) ?? item.facility;
    }
    return item.facility;
  }
  return item.facilityId ? facilityById.get(item.facilityId) : undefined;
}

export default async function DevicesPage({
  searchParams,
}: {
  searchParams: Promise<{
    organizationId?: string;
    facilityId?: string;
    type?: string;
    presence?: string;
  }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadDeviceMonitor(user)) return <ForbiddenState locale={locale} />;

  const params = await searchParams;
  const canRegister = canApproveStamps(user);
  const showOrganizationFilter = isTaxAuthority(user) || isPlatformAdmin(user);
  const organizationId = showOrganizationFilter
    ? await resolveOrganizationScope(params.organizationId)
    : await resolveOrganizationScope(undefined);

  const presenceFilter: "ONLINE" | "OFFLINE" | undefined =
    params.presence === "ONLINE" || params.presence === "OFFLINE"
      ? params.presence
      : undefined;

  const monitorFilters = {
    limit: 100,
    sortBy: "lastSeenAt",
    sortOrder: "desc" as const,
    organizationId: organizationId ?? undefined,
    facilityId: params.facilityId?.trim() || undefined,
    type: params.type?.trim() || undefined,
    presence: presenceFilter,
  };

  const [facilities, organizations, monitorResult, legacyResult] = await Promise.all([
    canRegister ? query((token) => listAllFacilities(token)) : Promise.resolve({ ok: true as const, data: [] }),
    showOrganizationFilter
      ? query((token) => listOrganizationsForScopePicker(token))
      : Promise.resolve({ ok: true as const, data: [] }),
    query((token) => queryDeviceMonitorList(token, monitorFilters)),
    query((token) => queryFactoryDevices(token)),
  ]);

  if (!monitorResult.ok) {
    return <PageFailure locale={locale} error={monitorResult.error} />;
  }

  const monitorUnavailable = monitorResult.data.listUnavailable;
  const useMonitor = !monitorUnavailable;
  const legacy = legacyResult.ok ? legacyResult.data : { items: [], listUnavailable: true };
  const devices: DeviceRow[] = useMonitor ? monitorResult.data.items : legacy.items;
  const listUnavailable = !useMonitor && legacy.listUnavailable;

  const facilityById = new Map(
    (facilities.ok ? facilities.data : []).map((facility) => [facility.id, facility]),
  );

  const organizationOptions = (organizations.ok ? organizations.data : []).map((org) => ({
    id: org.id,
    label: org.organizationCode ?? org.legalNameEn ?? org.id,
  }));

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.devicesTitle")}
        description={t(locale, "ops.devicesBody")}
      />
      <PageListShell>
        <ListSection title={t(locale, "ops.registeredPrintersSection")}>
          {useMonitor ? (
            <DeviceMonitorFilters
              locale={locale}
              filters={{
                organizationId: organizationId ?? undefined,
                facilityId: monitorFilters.facilityId,
                type: monitorFilters.type,
                presence: presenceFilter,
              }}
              showOrganizationFilter={showOrganizationFilter}
              organizationOptions={organizationOptions}
            />
          ) : null}
          {listUnavailable ? (
            <>
              <div
                className="mb-4 max-w-3xl rounded-[var(--radius-card)] border border-hairline bg-warning-soft px-4 py-3 text-sm leading-relaxed text-ink"
                role="status"
              >
                <p>{t(locale, "ops.devicesListUnavailable")}</p>
                <p className="mt-2 text-muted">{t(locale, "ops.devicesListUnavailableOps")}</p>
              </div>
              {canRegister ? <OpenFactoryDeviceForm locale={locale} /> : null}
            </>
          ) : null}
          <DataGrid
            locale={locale}
            features={{ ...LIST_GRID_FEATURES, edit: false }}
            viewHref="/devices/{id}"
            exportFilename="egms-devices"
            create={
              canRegister && facilities.ok
                ? {
                    label: t(locale, "ops.registerPrinter"),
                    title: t(locale, "ops.registerPrinter"),
                    description: t(locale, "ops.registerPrinterHint"),
                    form: <RegisterPrinterForm locale={locale} facilities={facilities.data} />,
                  }
                : undefined
            }
            rowIds={devices.map((item) => item.id)}
            searchValues={devices.map((item) => {
              const facility = resolveDeviceFacility(item, facilityById);
              return [
                item.deviceCode,
                isMonitorRow(item) ? item.type : undefined,
                isMonitorRow(item) ? item.presence : undefined,
                !isMonitorRow(item) ? item.printerClass : undefined,
                item.status,
                facility && "nameEn" in facility ? facility.nameEn : undefined,
              ]
                .filter(Boolean)
                .join(" ");
            })}
            columns={
              useMonitor
                ? [
                    t(locale, "ops.deviceCode"),
                    t(locale, "common.organization"),
                    t(locale, "common.facility"),
                    t(locale, "ops.deviceType"),
                    t(locale, "ops.presence"),
                    t(locale, "common.status"),
                  ]
                : [
                    t(locale, "ops.deviceCode"),
                    t(locale, "common.facility"),
                    t(locale, "ops.printerClass"),
                    t(locale, "common.status"),
                  ]
            }
            empty={
              listUnavailable
                ? t(locale, "ops.emptyPrintersListMissing")
                : t(locale, "ops.emptyPrinters")
            }
            rows={devices.map((item) => {
              if (isMonitorRow(item)) {
                const facility = resolveDeviceFacility(item, facilityById);
                return [
                  <span key={`${item.id}-c`} className="font-mono">
                    {item.deviceCode ?? item.id.slice(0, 8)}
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
                  facility ? (
                    <BilingualName
                      key={`${item.id}-f`}
                      en={facility.nameEn ?? ""}
                      am={facility.nameAm}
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
                  <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
                ];
              }
              const facility = item.facilityId ? facilityById.get(item.facilityId) : undefined;
              return [
                <span key={`${item.id}-c`} className="font-mono">
                  {item.deviceCode ?? item.id.slice(0, 8)}
                </span>,
                facility ? (
                  <BilingualName key={`${item.id}-f`} en={facility.nameEn} am={facility.nameAm} locale={locale} />
                ) : (
                  "—"
                ),
                item.printerClass ?? "—",
                <StatusBadge key={`${item.id}-s`} status={item.status} locale={locale} />,
              ];
            })}
          />
          {monitorUnavailable && !listUnavailable ? (
            <p className="mt-3 text-sm text-muted">{t(locale, "ops.devicesMonitorFallback")}</p>
          ) : null}
          {canRegister && !facilities.ok ? (
            <SectionFailure locale={locale} error={facilities.error} />
          ) : null}
        </ListSection>

        {canRegister ? (
          <ListSection title={t(locale, "ops.physicalProfilesSection")}>
            <p className="text-muted mb-4 max-w-3xl text-sm leading-relaxed">
              {t(locale, "ops.approveProfileHint")}
            </p>
            <ApprovePhysicalProfileForm locale={locale} />
          </ListSection>
        ) : null}
      </PageListShell>
    </>
  );
}
