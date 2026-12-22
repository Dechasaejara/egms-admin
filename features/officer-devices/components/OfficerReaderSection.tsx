import Link from "next/link";
import { listAllOfficerDevices } from "@/features/officer-devices/api";
import { RegisterOfficerDeviceForm } from "@/features/officer-devices/forms/RegisterOfficerDeviceForm";
import { DataGrid } from "@/components/ui/DataGrid";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canReadOfficerDevices,
  canRegisterOfficerDevice,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { NESTED_GRID_FEATURES } from "@/lib/nested-grid";
import { query } from "@/lib/query";

export async function OfficerReaderSection({
  locale,
  actor,
  officer,
}: {
  locale: Locale;
  actor: AuthUser;
  officer: AuthUser;
}) {
  if (!canReadOfficerDevices(actor)) return null;

  const devices = await query((token) =>
    listAllOfficerDevices(token, { officerId: officer.id }),
  );
  const canRegister =
    canRegisterOfficerDevice(actor) && (officer.status ?? "").toUpperCase() === "ACTIVE";
  const rows = devices.ok ? devices.data : [];

  return (
    <DetailPanel title={t(locale, "officerDevices.readerCardTitle")}>
      {!devices.ok ? <SectionFailure locale={locale} error={devices.error} /> : null}
      {devices.ok ? (
        <>
          <p className="mb-4 text-sm text-muted">{t(locale, "officerDevices.readerCardBody")}</p>
          <DataGrid
            locale={locale}
            features={NESTED_GRID_FEATURES}
            mobilePrimaryColumnId="column-1"
            exportFilename="egms-officer-readers"
            viewHref="/officer-devices/{id}"
            rowIds={rows.map((row) => row.id)}
            columns={[
              t(locale, "officerDevices.deviceCode"),
              t(locale, "officerDevices.displayName"),
              t(locale, "officerDevices.trustStatus"),
            ]}
            rows={rows.map((row) => [
              <span key={`${row.id}-code`} className="font-mono font-medium">
                {row.deviceCode}
              </span>,
              row.displayName ?? "—",
              <StatusBadge key={`${row.id}-s`} status={row.trustStatus} locale={locale} />,
            ])}
            searchValues={rows.map((row) =>
              [row.deviceCode, row.displayName, row.trustStatus].filter(Boolean).join(" "),
            )}
            empty={t(locale, "officerDevices.emptyForOfficer")}
          />
          {canRegister ? (
            <div className="mt-6 border-t border-line pt-6">
              <h3 className="mb-3 text-sm font-semibold text-ink">
                {t(locale, "officerDevices.registerReader")}
              </h3>
              <RegisterOfficerDeviceForm locale={locale} officers={[]} officerId={officer.id} modal={false} />
            </div>
          ) : null}
          {rows.length ? (
            <p className="mt-4 text-sm">
              <Link href="/officer-devices" className="text-link">
                {t(locale, "officerDevices.openList")}
              </Link>
            </p>
          ) : null}
        </>
      ) : null}
    </DetailPanel>
  );
}
