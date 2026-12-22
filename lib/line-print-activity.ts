import type { DeviceMonitorRow } from "@/lib/api/types";
import { monitorCodesInProgress, monitorRecentPulls } from "@/features/devices/monitor-print";
import { isPendingPullJobStatus, recentPullRows } from "@/features/devices/monitor-pull";

/** True when monitor shows stamps in flight on this line's printers. */
export function linePrintPullActive(printers: DeviceMonitorRow[]): boolean {
  if (
    printers.some((row) => {
      const count = monitorCodesInProgress(row.print);
      return count != null && count > 0;
    })
  ) {
    return true;
  }
  return printers.some((row) =>
    recentPullRows(monitorRecentPulls(row.print)).some((pull) =>
      isPendingPullJobStatus(pull.status),
    ),
  );
}

export function earliestPendingPullExpiresAt(printers: DeviceMonitorRow[]): string | null {
  let bestTs: number | null = null;
  let bestIso: string | null = null;
  for (const row of printers) {
    for (const pull of recentPullRows(monitorRecentPulls(row.print))) {
      if (!isPendingPullJobStatus(pull.status)) continue;
      const expiresAt = pull.expiresAt;
      if (typeof expiresAt !== "string") continue;
      const ts = Date.parse(expiresAt);
      if (!Number.isFinite(ts)) continue;
      if (bestTs == null || ts < bestTs) {
        bestTs = ts;
        bestIso = expiresAt;
      }
    }
  }
  return bestIso;
}

export function sumPrintInProgress(printers: DeviceMonitorRow[]): number {
  return printers.reduce((sum, row) => {
    const count = monitorCodesInProgress(row.print);
    return sum + (count ?? 0);
  }, 0);
}
