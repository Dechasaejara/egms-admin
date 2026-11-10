import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { queryDeviceMonitorList } from "@/lib/api/device-monitor";
import { queryFactoryDevices } from "@/lib/api/factory-print";
import { listOrganizationsForScopePicker } from "@/lib/api/organizations";
import { listAllFacilities } from "@/lib/platform-lists";
import { ApprovePhysicalProfileForm } from "@/components/forms/ApprovePhysicalProfileForm";
import { OpenFactoryDeviceForm } from "@/components/forms/OpenFactoryDeviceForm";
import { RegisterPrinterForm } from "@/components/forms/RegisterPrinterForm";
import { ReclassifyPrinterForm } from "@/components/forms/ReclassifyPrinterForm";
import { BilingualName } from "@/components/ui/Bilingual";
import { DataGrid } from "@/components/ui/DataGrid";
import { ListSection, PageListShell } from "@/components/ui/PageListShell";
import { OrganizationScopeFilter } from "@/components/ui/OrganizationScopeFilter";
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
import {
  organizationScopeParam,
  resolveOrganizationScope,
} from "@/lib/organization-scope.server";
import { query } from "@/lib/query";
import type { DeviceMonitorRow, FactoryDevice } from "@/lib/api/types";

type DeviceRow = DeviceMonitorRow | FactoryDevice;

const DEVICE_TYPES = [
  "PRINTER",
  "CAMERA",
  "SCANNER",
  "SENSOR",
  "VALIDATION_DEVICE",
  "PACKAGING_DEVICE",
  "PRODUCTION_LINE_CONTROLLER",
  "OTHER",
] as const;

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
  searchParams: Promise<{ organizationId?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadDeviceMonitor(user)) return <ForbiddenState locale={locale} />;

  const params = await searchParams;
  const canManage = canApproveStamps(user);
  const showOrganizationFilter = isTaxAuthority(user) || isPlatformAdmin(user);
  const organizationId = showOrganizationFilter
    ? await resolveOrganizationScope(params.organizationId)
    : await resolveOrganizationScope(undefined);
  const organizationParam = showOrganizationFilter
    ? await organizationScopeParam(params.organizationId)
    : undefined;

  const [facilities, organizations, monitorResult] = await Promise.all([
    canManage ? query((token) => listAllFacilities(token)) : Promise.resolve({ ok: true as const, data: [] }),
    showOrganizationFilter
      ? query((token) => listOrganizationsForScopePicker(token))
      : Promise.resolve({ ok: true as const, data: [] }),
    query((token) =>
      queryDeviceMonitorList(token, {
        limit: 100,
        sortBy: "lastSeenAt",
        sortOrder: "desc",
        organizationId: organizationId ?? undefined,
      }),
    ),
  ]);

  if (!monitorResult.ok) {
    return <PageFailure locale={locale} error={monitorResult.error} />;
  }

  const monitorUnavailable = monitorResult.data.listUnavailable;
  const useMonitor = !monitorUnavailable;

  const legacyResult = useMonitor
    ? null
    : await query((token) => queryFactoryDevices(token));

  const legacy = legacyResult?.ok
    ? legacyResult.data
    : { items: [], listUnavailable: true as const };
  const devices: DeviceRow[] = useMonitor ? monitorResult.data.items : legacy.items;
  const listUnavailable = !useMonitor && legacy.listUnavailable;

  const facilityById = new Map(
    (facilities.ok ? facilities.data : []).map((facility) => [facility.id, facility]),
  );

  const presenceOptions = ["ONLINE", "OFFLINE"];
  const statusOptions = [...new Set(devices.map((item) => item.status).filter(Boolean))].sort();
  const typeOptions = useMonitor
    ? [
        ...new Set(
          devices
            .filter(isMonitorRow)
            .map((item) => item.type ?? item.printerClass)
            .filter(Boolean) as string[],
        ),
      ].sort()
    : [
        ...new Set(
          devices
            .filter((item): item is FactoryDevice => !isMonitorRow(item))
            .map((item) => item.printerClass)
            .filter(Boolean) as string[],
        ),
      ].sort();

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "ops.devicesTitle")}
        description={t(locale, "ops.devicesBody")}
        actions={
          showOrganizationFilter ? (
            organizations.ok ? (
              <OrganizationScopeFilter
                locale={locale}
                organizations={organizations.data}
                value={organizationParam ?? "all"}
                includeAll
              />
            ) : (
              <SectionFailure locale={locale} error={organizations.error} />
            )
          ) : undefined
        }
      />
      <PageListShell>
        {listUnavailable ? (
          <>
            <div
              className="mb-4 max-w-3xl rounded-[var(--radius-card)] border border-hairline bg-warning-soft px-4 py-3 text-sm leading-relaxed text-ink"
              role="status"
            >
              <p>{t(locale, "ops.devicesListUnavailable")}</p>
              <p className="mt-2 text-muted">{t(locale, "ops.devicesListUnavailableOps")}</p>
            </div>
            {canManage ? <OpenFactoryDeviceForm locale={locale} /> : null}
          </>
        ) : null}
        <DataGrid
          locale={locale}
          features={LIST_GRID_FEATURES}
          viewHref="/devices/{id}"
          exportFilename="egms-devices"
          create={
            canManage && facilities.ok
              ? {
                  label: t(locale, "ops.registerPrinter"),
                  title: t(locale, "ops.registerPrinter"),
                  description: t(locale, "ops.registerPrinterHint"),
                  form: <RegisterPrinterForm locale={locale} facilities={facilities.data} />,
                }
              : undefined
          }
          edit={
            canManage
              ? {
                  title: t(locale, "ops.reclassify"),
                  description: t(locale, "ops.reclassifyHint"),
                  forms: Object.fromEntries(
                    devices.map((item) => [
                      item.id,
                      <ReclassifyPrinterForm
                        key={item.id}
                        locale={locale}
                        deviceId={item.id}
                        printerClass={
                          isMonitorRow(item)
                            ? item.printerClass ?? (item.type === "PRINTER" ? "LINE" : undefined)
                            : item.printerClass
                        }
                      />,
                    ]),
                  ),
                }
              : undefined
          }
          rowIds={devices.map((item) => item.id)}
          searchValues={devices.map((item) => {
            const facility = resolveDeviceFacility(item, facilityById);
            const orgEn =
              isMonitorRow(item) && item.organization
                ? item.organization.legalNameEn ?? item.organization.organizationCode
                : undefined;
            return [
              item.deviceCode,
              item.id,
              isMonitorRow(item) ? item.type : undefined,
              isMonitorRow(item) ? item.presence : undefined,
              !isMonitorRow(item) ? item.printerClass : undefined,
              item.status,
              orgEn,
              facility && "nameEn" in facility ? facility.nameEn : undefined,
              facility && "nameAm" in facility ? facility.nameAm : undefined,
            ]
              .filter(Boolean)
              .join(" ");
          })}
          sortValues={devices.map((item) => {
            const facility = resolveDeviceFacility(item, facilityById);
            return {
              deviceCode: item.deviceCode ?? item.id,
              organization:
                isMonitorRow(item) && item.organization
                  ? item.organization.legalNameEn ?? item.organization.organizationCode
                  : "",
              facility: facility && "nameEn" in facility ? facility.nameEn : "",
              type: isMonitorRow(item) ? item.type ?? item.printerClass : item.printerClass,
              presence: isMonitorRow(item) ? item.presence : "",
              status: item.status,
            };
          })}
          columns={
            useMonitor
              ? [
                  { id: "deviceCode", label: t(locale, "ops.deviceCode"), sortable: true },
                  { id: "organization", label: t(locale, "common.organization"), sortable: true },
                  { id: "facility", label: t(locale, "common.facility"), sortable: true },
                  {
                    id: "type",
                    label: t(locale, "ops.deviceType"),
                    sortable: true,
                    filterable: true,
                    filter: "select",
                    filterOptions: typeOptions.length ? typeOptions : [...DEVICE_TYPES],
                  },
                  {
                    id: "presence",
                    label: t(locale, "ops.presence"),
                    sortable: true,
                    filterable: true,
                    filter: "select",
                    filterOptions: presenceOptions,
                  },
                  {
                    id: "status",
                    label: t(locale, "common.status"),
                    sortable: true,
                    filterable: true,
                    filter: "select",
                    filterOptions: statusOptions,
                  },
                ]
              : [
                  { id: "deviceCode", label: t(locale, "ops.deviceCode"), sortable: true },
                  { id: "facility", label: t(locale, "common.facility"), sortable: true },
                  {
                    id: "printerClass",
                    label: t(locale, "ops.printerClass"),
                    sortable: true,
                    filterable: true,
                    filter: "select",
                    filterOptions: typeOptions,
                  },
                  {
                    id: "status",
                    label: t(locale, "common.status"),
                    sortable: true,
                    filterable: true,
                    filter: "select",
                    filterOptions: statusOptions,
                  },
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
        {canManage && !facilities.ok ? (
          <SectionFailure locale={locale} error={facilities.error} />
        ) : null}

        {canManage ? (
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
