import { SERVER_LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { RegisterOfficerDeviceForm } from "@/features/officer-devices/forms/RegisterOfficerDeviceForm";
import {
  officerDeviceTrustFacetOptions,
  type OfficerDevicesListUrlQuery,
} from "@/features/officer-devices/list-query";
import { DataGrid } from "@/components/ui/DataGrid";
import { SectionFailure } from "@/components/ui/QueryState";
import { ServerListToolbar } from "@/components/ui/ServerListToolbar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { displayName } from "@/lib/auth/permissions";
import { t, type Locale } from "@/lib/i18n";
import type { AuthUser } from "@/lib/api/types";
import type { OfficerDeviceDetail } from "@/features/officer-devices/api";
import type { QueryResult } from "@/lib/query";

export type OfficerDevicesListGridModel = {
  rows: OfficerDeviceDetail[];
  canRegister: boolean;
  officers: QueryResult<AuthUser[]> | null;
  listQuery: OfficerDevicesListUrlQuery;
  serverPagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

export function OfficerDevicesListGrid({
  locale,
  model,
}: {
  locale: Locale;
  model: OfficerDevicesListGridModel;
}) {
  const { rows, canRegister, officers, listQuery, serverPagination } = model;
  const officerFilter = listQuery.officerId;
  const trustStatus = listQuery.trustStatus;
  const officerRows = officers?.ok ? officers.data : [];
  const officerById = new Map(officerRows.map((officer) => [officer.id, officer]));
  const activeOfficers = officerRows.filter(
    (officer) => (officer.status ?? "").toUpperCase() === "ACTIVE",
  );
  const registerFormReady = Boolean(officers?.ok && activeOfficers.length);
  const officerOptions = officerRows.map((officer) => ({
    value: officer.id,
    label: displayName(officer),
    searchText: [displayName(officer), officer.id].join(" "),
  }));
  const hasFilters = Boolean(officerFilter || trustStatus);

  return (
    <>
      {officers && !officers.ok ? (
        <SectionFailure locale={locale} error={officers.error} />
      ) : null}
      {officers === null ? (
        <p className="mb-4 text-sm text-muted">
          {t(locale, "officerDevices.fieldOfficersForbidden")}
        </p>
      ) : null}
      <DataGrid
        locale={locale}
        features={{ ...SERVER_LIST_GRID_FEATURES, edit: false }}
        mobilePrimaryColumnId="displayName"
        exportFilename="egms-officer-devices"
        viewHref="/officer-devices/{id}"
        serverPagination={serverPagination}
        initialPageSize={listQuery.pageSize}
        toolbar={
          <ServerListToolbar
            locale={locale}
            facets={[
              {
                param: "officerId",
                value: officerFilter ?? "",
                options: officerOptions,
                placeholder: t(locale, "grid.allValues"),
                ariaLabel: t(locale, "officerDevices.fieldOfficer"),
              },
              {
                param: "trustStatus",
                value: trustStatus ?? "",
                options: officerDeviceTrustFacetOptions(locale),
                placeholder: t(locale, "grid.allValues"),
                ariaLabel: t(locale, "officerDevices.trustStatus"),
              },
            ]}
          />
        }
        create={
          canRegister
            ? {
                label: t(locale, "officerDevices.registerReader"),
                title: t(locale, "officerDevices.registerReader"),
                description: t(locale, "officerDevices.registerBody"),
                form: registerFormReady ? (
                  <RegisterOfficerDeviceForm
                    locale={locale}
                    officers={activeOfficers}
                  />
                ) : (
                  <p className="text-sm text-muted">
                    {t(
                      locale,
                      officers?.ok
                        ? "officerDevices.registerNeedsActiveOfficer"
                        : "officerDevices.registerNeedsFieldOfficers",
                    )}
                  </p>
                ),
              }
            : undefined
        }
        rowIds={rows.map((row) => row.id)}
        columns={[
          { id: "deviceCode", label: t(locale, "officerDevices.deviceCode") },
          { id: "displayName", label: t(locale, "officerDevices.displayName") },
          { id: "officer", label: t(locale, "officerDevices.fieldOfficer") },
          { id: "trustStatus", label: t(locale, "officerDevices.trustStatus") },
        ]}
        empty={
          hasFilters
            ? t(locale, "grid.noResults")
            : t(locale, "officerDevices.emptyList")
        }
        rows={rows.map((row) => {
          const officer =
            (row.officerId ? officerById.get(row.officerId) : undefined) ??
            (row.officer
              ? {
                  ...row.officer,
                  id: row.officer.id ?? row.officerId ?? row.id,
                  email: "",
                  userType: "FIELD_OFFICER",
                }
              : undefined);
          const officerLabel = officer
            ? displayName(officer)
            : (row.officerId ?? "—");
          return [
            <span key={`${row.id}-code`} className="font-mono font-medium">
              {row.deviceCode ?? "—"}
            </span>,
            row.displayName ?? "—",
            officerLabel,
            <StatusBadge
              key={`${row.id}-s`}
              status={row.trustStatus}
              locale={locale}
            />,
          ];
        })}
      />
    </>
  );
}
