import Link from "next/link";
import { DropdownField } from "@/components/ui/Dropdown";
import { t, type Locale } from "@/lib/i18n";
import type { DeviceMonitorFilters as MonitorFilters } from "@/lib/api/device-monitor";

const FILTER_BASE = "/devices";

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

export function DeviceMonitorFilters({
  locale,
  filters,
  showOrganizationFilter,
  organizationOptions,
}: {
  locale: Locale;
  filters: MonitorFilters & { organizationId?: string };
  showOrganizationFilter: boolean;
  organizationOptions: Array<{ id: string; label: string }>;
}) {
  return (
    <form
      className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      method="get"
      action={FILTER_BASE}
    >
      {showOrganizationFilter ? (
        <DropdownField
          locale={locale}
          label={t(locale, "common.organization")}
          name="organizationId"
          defaultValue={filters.organizationId ?? ""}
          searchable={false}
          options={[
            { value: "", label: t(locale, "common.all") },
            ...organizationOptions.map((org) => ({ value: org.id, label: org.label })),
          ]}
        />
      ) : null}
      <label className="grid gap-1">
        <span className="label">{t(locale, "common.facility")}</span>
        <input
          className="field min-h-11 font-mono"
          name="facilityId"
          defaultValue={filters.facilityId ?? ""}
          placeholder={t(locale, "ops.facilityIdFilter")}
        />
      </label>
      <DropdownField
        locale={locale}
        label={t(locale, "ops.deviceType")}
        name="type"
        defaultValue={filters.type ?? ""}
        searchable={false}
        options={[
          { value: "", label: t(locale, "common.all") },
          ...DEVICE_TYPES.map((type) => ({ value: type, label: type })),
        ]}
      />
      <DropdownField
        locale={locale}
        label={t(locale, "ops.presence")}
        name="presence"
        defaultValue={filters.presence ?? ""}
        searchable={false}
        options={[
          { value: "", label: t(locale, "ops.presenceAll") },
          { value: "ONLINE", label: "ONLINE" },
          { value: "OFFLINE", label: "OFFLINE" },
        ]}
      />
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
        <button type="submit" className="btn btn-primary min-h-11">
          {t(locale, "common.apply")}
        </button>
        <Link href={FILTER_BASE} className="btn btn-secondary min-h-11">
          {t(locale, "grid.resetFilters")}
        </Link>
      </div>
    </form>
  );
}
