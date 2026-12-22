import type { DeviceMonitorRow } from "@/lib/api/types";
import Link from "next/link";
import { NavIcon } from "@/components/layout/NavIcon";
import { BilingualName } from "@/components/ui/Bilingual";
import { DetailPanel } from "@/components/ui/DetailLayout";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { shortEntityId } from "@/features/devices/monitor-device";
import { t, type Locale } from "@/lib/i18n";

export function DeviceMonitorProductionLinesPanel({
  locale,
  row,
  embedded = false,
}: {
  locale: Locale;
  row: DeviceMonitorRow;
  embedded?: boolean;
}) {
  const lines = row.productionLines ?? [];
  if (lines.length === 0) return null;

  const table = (
    <div className="table-scroll mt-2">
        <table className="ui-table">
          <thead>
            <tr>
              <th>{t(locale, "common.name")}</th>
              <th>{t(locale, "ops.physicalProfile")}</th>
              <th>{t(locale, "ops.profileId")}</th>
              <th>{t(locale, "ops.printLineQueue")}</th>
              <th>{t(locale, "nav.lineOperations")}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, index) => (
              <tr key={line.id ?? `line-${index}`}>
                <td>
                  <BilingualName
                    en={line.nameEn ?? shortEntityId(line.id)}
                    am={line.nameAm}
                    locale={locale}
                  />
                </td>
                <td>
                  {line.physicalProfileStatus ? (
                    <StatusBadge status={line.physicalProfileStatus} locale={locale} />
                  ) : (
                    "—"
                  )}
                </td>
                <td className="font-mono text-xs">
                  {line.physicalProfileId ?? line.profileId ?? "—"}
                </td>
                <td>{line.lineQueue != null ? String(line.lineQueue) : "—"}</td>
                <td>
                  {line.id && !line.id.startsWith("missing-line-") ? (
                    <Link href={`/operations/${line.id}`} className="ui-link text-sm">
                      {t(locale, "ops.factoryPrintConsole")}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
  );

  if (embedded) return table;

  return (
    <DetailPanel
      title={t(locale, "devicesDetail.tabLines")}
      description={t(locale, "devicesDetail.linesHint")}
      tabLabel={t(locale, "devicesDetail.tabLines")}
      tabIcon="facility"
      icon={<NavIcon name="facility" />}
    >
      {table}
    </DetailPanel>
  );
}
