import Link from "next/link";
import { listDeviceMonitorPage } from "@/features/devices/api";
import { ApprovePhysicalProfileForm } from "@/features/devices/forms/ApprovePhysicalProfileForm";
import { ListSection } from "@/components/ui/PageListShell";
import { SectionFailure } from "@/components/ui/QueryState";
import { t, type Locale } from "@/lib/i18n";
import { query } from "@/lib/query";

function pendingProfiles(rows: Awaited<ReturnType<typeof listDeviceMonitorPage>>["data"]) {
  const items: Array<{
    profileId: string;
    deviceCode?: string;
    deviceId: string;
    lineName?: string;
    status?: string;
  }> = [];
  for (const row of rows) {
    if (row.type !== "PRINTER" && row.printerClass !== "LINE" && row.printerClass !== "HANDHELD") {
      continue;
    }
    for (const line of row.productionLines ?? []) {
      const status = (line.physicalProfileStatus ?? "").toUpperCase();
      const profileId = line.physicalProfileId ?? line.profileId;
      if (!profileId) continue;
      if (status && status !== "PENDING" && status !== "DRAFT" && status !== "SUBMITTED") {
        continue;
      }
      items.push({
        profileId: String(profileId),
        deviceCode: row.deviceCode,
        deviceId: row.id,
        lineName: line.nameEn ?? line.id.slice(0, 8),
        status: line.physicalProfileStatus,
      });
    }
  }
  return items;
}

/** Tax — approve drafts surfaced from monitor productionLines (wave 17 step 3). */
export async function PhysicalProfilePendingPanel({ locale }: { locale: Locale }) {
  const monitor = await query((token) =>
    listDeviceMonitorPage(token, { type: "PRINTER", limit: 100, sortBy: "deviceCode", sortOrder: "asc" }),
  );
  if (!monitor.ok) {
    return <SectionFailure locale={locale} error={monitor.error} />;
  }

  const pending = pendingProfiles(monitor.data.data);

  return (
    <ListSection title={t(locale, "ops.physicalProfilesSection")}>
      <p className="text-muted mb-4 max-w-3xl text-sm leading-relaxed">
        {t(locale, "ops.approveProfileHint")}
      </p>
      {pending.length > 0 ? (
        <div className="table-scroll mb-6">
          <table className="ui-table">
            <thead>
              <tr>
                <th>{t(locale, "ops.profileId")}</th>
                <th>{t(locale, "ops.deviceCode")}</th>
                <th>{t(locale, "nav.lineOperations")}</th>
                <th>{t(locale, "common.status")}</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((row) => (
                <tr key={row.profileId}>
                  <td className="font-mono text-sm">{row.profileId}</td>
                  <td className="font-mono">
                    <Link href={`/devices/${row.deviceId}`} className="ui-link">
                      {row.deviceCode ?? row.deviceId.slice(0, 8)}
                    </Link>
                  </td>
                  <td>{row.lineName}</td>
                  <td>{row.status ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mb-4 text-sm text-ink-soft">{t(locale, "ops.noPendingProfiles")}</p>
      )}
      <ApprovePhysicalProfileForm locale={locale} defaultProfileId={pending[0]?.profileId} />
    </ListSection>
  );
}
