import { DropdownField } from "@/components/ui/Dropdown";
import type { AuthUser } from "@/lib/api/types";
import { displayName } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";

const FILTER_BASE = "/officer-devices";

const TRUST_STATUSES = ["UNKNOWN", "TRUSTED", "REVOKED"] as const;

export function OfficerDeviceFilters({
  locale,
  officerId,
  trustStatus,
  officers,
}: {
  locale: Locale;
  officerId?: string;
  trustStatus?: string;
  officers: AuthUser[];
}) {
  return (
    <form
      className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      method="get"
      action={FILTER_BASE}
    >
      <DropdownField
        locale={locale}
        label={t(locale, "officerDevices.fieldOfficer")}
        name="officerId"
        defaultValue={officerId ?? ""}
        options={[
          { value: "", label: t(locale, "common.all") },
          ...officers.map((officer) => ({
            value: officer.id,
            label: displayName(officer),
            searchText: [officer.username, officer.email, displayName(officer)].join(" "),
          })),
        ]}
      />
      <DropdownField
        locale={locale}
        label={t(locale, "officerDevices.trustStatus")}
        name="trustStatus"
        defaultValue={trustStatus ?? ""}
        searchable={false}
        options={[
          { value: "", label: t(locale, "common.all") },
          ...TRUST_STATUSES.map((status) => ({ value: status, label: status })),
        ]}
      />
      <div className="flex items-end gap-2">
        <button type="submit" className="btn btn-secondary min-h-[var(--touch)]">
          {t(locale, "common.filter")}
        </button>
      </div>
    </form>
  );
}
