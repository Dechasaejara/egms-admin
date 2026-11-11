import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { RegisterOfficerDeviceForm } from "@/components/forms/RegisterOfficerDeviceForm";
import { listAllOfficerDevices } from "@/lib/api/officer-devices";
import { listAllFieldOfficers } from "@/lib/api/field-officers";
import { DataGrid } from "@/components/ui/DataGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageListShell } from "@/components/ui/PageListShell";
import { ForbiddenState, PageFailure, SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canReadFieldOfficers,
  canReadOfficerDevices,
  canRegisterOfficerDevice,
  displayName,
} from "@/lib/auth/permissions";
import { t } from "@/lib/i18n";
import { query } from "@/lib/query";
import { loadPageBootstrap } from "@/lib/page-bootstrap";

const TRUST_STATUSES = ["UNKNOWN", "TRUSTED", "REVOKED"] as const;

export default async function OfficerDevicesPage() {
  const { locale, session } = await loadPageBootstrap();
  const { user } = session;
  if (!canReadOfficerDevices(user)) return <ForbiddenState locale={locale} />;

  const devices = await query((token) => listAllOfficerDevices(token));
  const officers = canReadFieldOfficers(user)
    ? await query((token) => listAllFieldOfficers(token))
    : null;

  if (!devices.ok) return <PageFailure locale={locale} error={devices.error} />;

  const officerRows = officers?.ok ? officers.data : [];
  const officerById = new Map(officerRows.map((officer) => [officer.id, officer]));
  const canRegister = canRegisterOfficerDevice(user);
  const activeOfficers = officerRows.filter(
    (officer) => (officer.status ?? "").toUpperCase() === "ACTIVE",
  );
  const registerFormReady = Boolean(officers?.ok && activeOfficers.length);

  const trustOptions = Array.from(
    new Set(
      devices.data
        .map((row) => (row.trustStatus ?? "").toUpperCase())
        .filter(Boolean),
    ),
  ).sort();

  return (
    <>
      <PageHeader
        locale={locale}
        title={t(locale, "officerDevices.listTitle")}
        description={t(locale, "officerDevices.listBody")}
      />
      <PageListShell>
        {officers && !officers.ok ? (
          <SectionFailure locale={locale} error={officers.error} />
        ) : null}
        {officers === null ? (
          <p className="text-sm text-muted">{t(locale, "officerDevices.fieldOfficersForbidden")}</p>
        ) : null}
        <DataGrid
          locale={locale}
          features={{ ...LIST_GRID_FEATURES, edit: false }}
          exportFilename="egms-officer-devices"
          viewHref="/officer-devices/{id}"
          create={
            canRegister
              ? {
                  label: t(locale, "officerDevices.registerReader"),
                  title: t(locale, "officerDevices.registerReader"),
                  description: t(locale, "officerDevices.registerBody"),
                  form: registerFormReady ? (
                    <RegisterOfficerDeviceForm locale={locale} officers={activeOfficers} />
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
          rowIds={devices.data.map((row) => row.id)}
          searchValues={devices.data.map((row) => {
            const officer = row.officerId ? officerById.get(row.officerId) : undefined;
            return [
              row.deviceCode,
              row.displayName,
              row.trustStatus,
              officer ? displayName(officer) : row.officerId,
            ]
              .filter(Boolean)
              .join(" ");
          })}
          sortValues={devices.data.map((row) => {
            const officer = row.officerId ? officerById.get(row.officerId) : undefined;
            return {
              deviceCode: row.deviceCode ?? row.id,
              displayName: row.displayName ?? "",
              officer: officer ? displayName(officer) : (row.officerId ?? ""),
              trustStatus: row.trustStatus ?? "",
            };
          })}
          columns={[
            { id: "deviceCode", label: t(locale, "officerDevices.deviceCode") },
            { id: "displayName", label: t(locale, "officerDevices.displayName") },
            {
              id: "officer",
              label: t(locale, "officerDevices.fieldOfficer"),
              filterable: true,
              filter: "select",
            },
            {
              id: "trustStatus",
              label: t(locale, "officerDevices.trustStatus"),
              filterable: true,
              filter: "select",
              filterOptions: trustOptions.length ? trustOptions : [...TRUST_STATUSES],
            },
          ]}
          empty={t(locale, "officerDevices.emptyList")}
          rows={devices.data.map((row) => {
            const officer = row.officerId ? officerById.get(row.officerId) : undefined;
            return [
              <span key={`${row.id}-code`} className="font-mono font-medium">
                {row.deviceCode}
              </span>,
              row.displayName ?? "—",
              officer ? displayName(officer) : (row.officerId ?? "—"),
              <StatusBadge key={`${row.id}-s`} status={row.trustStatus} locale={locale} />,
            ];
          })}
        />
      </PageListShell>
    </>
  );
}
