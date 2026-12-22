import Link from "next/link";
import { AttachLinePrinterForm } from "@/features/operations/forms/AttachLinePrinterForm";
import { CreateLinePhysicalProfileForm } from "@/features/operations/forms/CreateLinePhysicalProfileForm";
import { listFacilityPrinters, printerOnLine } from "@/lib/line-printers";
import type { DeviceMonitorRow } from "@/lib/api/types";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { ListSection } from "@/components/ui/PageListShell";
import { SectionFailure } from "@/components/ui/QueryState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  canManagePrintPool,
  canReadLineDevice,
  canUpdateProductionLine,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";
import { query } from "@/lib/query";

export async function LinePrintersPanel({
  locale,
  user,
  facilityId,
  productionLineId,
  lineCommissioned,
  attachedPrinters,
}: {
  locale: Locale;
  user: AuthUser;
  facilityId: string;
  productionLineId: string;
  lineCommissioned: boolean;
  /** Line console already loaded printers — avoids empty attach/profile dropdowns. */
  attachedPrinters?: DeviceMonitorRow[];
}) {
  if (!canReadLineDevice(user)) {
    return null;
  }
  const canAttach = canUpdateProductionLine(user) && lineCommissioned;
  const canProfile = canManagePrintPool(user) && lineCommissioned;

  const printersResult = await query((token) => listFacilityPrinters(token, facilityId));
  if (!printersResult.ok) {
    return (
      <DetailPanel title={t(locale, "ops.linePrinters")}>
        <SectionFailure locale={locale} error={printersResult.error} />
      </DetailPanel>
    );
  }

  const onLine =
    attachedPrinters ??
    printersResult.data.filter((row) => printerOnLine(row, productionLineId));
  const attachCandidates = printersResult.data.filter(
    (row) => !printerOnLine(row, productionLineId),
  );

  return (
    <DetailPanel
      title={t(locale, "ops.linePrinters")}
      description={t(locale, "ops.linePrintersHint")}
      tabLabel={t(locale, "ops.linePrinters")}
      tabIcon="line"
    >
      {onLine.length === 0 ? (
        <p className="mb-4 text-sm text-ink-soft">{t(locale, "ops.noLinePrinters")}</p>
      ) : (
        <PrinterTable locale={locale} productionLineId={productionLineId} rows={onLine} />
      )}
      {canAttach ? (
        <ListSection title={t(locale, "ops.attachPrinter")}>
          <p className="text-muted mb-3 text-sm">{t(locale, "ops.attachPrinterHint")}</p>
          <AttachLinePrinterForm
            locale={locale}
            productionLineId={productionLineId}
            facilityId={facilityId}
            candidates={attachCandidates}
          />
        </ListSection>
      ) : null}
      {canProfile ? (
        <ListSection title={t(locale, "ops.physicalProfileDraft")}>
          <p className="text-muted mb-3 text-sm">{t(locale, "ops.physicalProfileDraftHint")}</p>
          <CreateLinePhysicalProfileForm
            locale={locale}
            productionLineId={productionLineId}
            facilityId={facilityId}
            linePrinters={onLine}
          />
        </ListSection>
      ) : null}
    </DetailPanel>
  );
}

function PrinterTable({
  locale,
  productionLineId,
  rows,
}: {
  locale: Locale;
  productionLineId: string;
  rows: DeviceMonitorRow[];
}) {
  return (
    <div className="table-scroll mb-4">
      <table className="ui-table">
        <thead>
          <tr>
            <th>{t(locale, "ops.deviceCode")}</th>
            <th>{t(locale, "ops.printerClass")}</th>
            <th>{t(locale, "ops.physicalProfile")}</th>
            <th>{t(locale, "common.status")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const membership = row.productionLines?.find((line) => line.id === productionLineId);
            return (
              <tr key={row.id}>
                <td className="font-mono">
                  <Link href={`/devices/${row.id}`} className="ui-link">
                    {row.deviceCode ?? row.id.slice(0, 8)}
                  </Link>
                </td>
                <td>{row.printerClass ?? "—"}</td>
                <td>
                  {membership?.physicalProfileStatus ? (
                    <StatusBadge status={membership.physicalProfileStatus} locale={locale} />
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  {row.status ? <StatusBadge status={row.status} locale={locale} /> : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
