import { LIST_GRID_FEATURES } from "@/lib/nested-grid";
import { RegisterOfficerDeviceForm } from "@/components/forms/RegisterOfficerDeviceForm";
import { OfficerDeviceFilters } from "@/components/officer-devices/OfficerDeviceFilters";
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
import { requireSession } from "@/lib/dal";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function OfficerDevicesPage({
  searchParams,
}: {
  searchParams: Promise<{ officerId?: string; trustStatus?: string }>;
}) {
  const locale = await getLocale();
  const { user } = await requireSession();
  if (!canReadOfficerDevices(user)) return <ForbiddenState locale={locale} />;

  const params = await searchParams;
  const officerId = params.officerId?.trim() || undefined;
  const trustStatus = params.trustStatus?.trim() || undefined;

  const devices = await query((token) =>
    listAllOfficerDevices(token, { officerId, trustStatus }),
  );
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
        <OfficerDeviceFilters
          locale={locale}
          officerId={officerId}
          trustStatus={trustStatus}
          officers={officerRows}
        />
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
          columns={[
            t(locale, "officerDevices.deviceCode"),
            t(locale, "officerDevices.displayName"),
            t(locale, "officerDevices.fieldOfficer"),
            t(locale, "officerDevices.trustStatus"),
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
