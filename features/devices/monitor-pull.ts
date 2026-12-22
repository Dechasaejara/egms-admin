import type { DeviceMonitorPrintStats, DeviceMonitorRow } from "@/lib/api/types";
import {
  hasMonitorPrintBlock,
  monitorCodesInProgress,
  monitorRecentPulls,
} from "@/features/devices/monitor-print";
import type { Locale, MessageKey } from "@/lib/i18n";
import { t } from "@/lib/i18n";

export function recentPullRows(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) =>
    row && typeof row === "object" ? [row as Record<string, unknown>] : [],
  );
}

export function isPendingPullJobStatus(status: unknown) {
  return String(status ?? "").toUpperCase().includes("PENDING");
}

/** Latest open pull job on this printer (not stamp inventory PULLED). */
export function activeDevicePull(print?: DeviceMonitorPrintStats) {
  const pulls = recentPullRows(monitorRecentPulls(print));
  return (
    pulls.find((pull) => isPendingPullJobStatus(pull.status)) ??
    pulls.find((pull) => pull.status != null) ??
    null
  );
}

export function deviceHasOpenPull(row: DeviceMonitorRow) {
  if (!hasMonitorPrintBlock(row.print)) return false;
  const inProgress = monitorCodesInProgress(row.print);
  if (inProgress != null && inProgress > 0) return true;
  return recentPullRows(monitorRecentPulls(row.print)).some((pull) =>
    isPendingPullJobStatus(pull.status),
  );
}

export function pullJobStatusMessageKey(status: unknown): MessageKey | null {
  const raw = String(status ?? "").toUpperCase();
  if (!raw) return null;
  if (raw === "PULLED") return "ops.pullJobOpen";
  if (isPendingPullJobStatus(status)) return "ops.pullJobPending";
  if (raw.includes("EXPIRED")) return "ops.printExpired";
  if (raw.includes("FAIL") || raw.includes("REJECT")) return "ops.printFailed";
  if (raw.includes("ACCEPT") || raw.includes("COMPLETE") || raw.includes("SUCCESS")) {
    return "ops.pullJobCompleted";
  }
  return null;
}

export function pullJobStatusLabel(locale: Locale, status: unknown) {
  const key = pullJobStatusMessageKey(status);
  if (key) return t(locale, key);
  const raw = String(status ?? "").trim();
  return raw || "—";
}

export function pullJobMetric(value: unknown) {
  if (value == null || value === "") return "—";
  return String(value);
}

/** Stamp UUIDs on a printer pull row (wave 24 `recentPulls` — field names vary by gateway). */
export function pullRowStampIds(pull: Record<string, unknown>): string[] {
  const single = pull.stampId ?? pull.stamp_id;
  if (typeof single === "string" && single.trim()) return [single.trim()];

  const stamp = pull.stamp;
  if (stamp && typeof stamp === "object") {
    const id = (stamp as { id?: unknown }).id;
    if (typeof id === "string" && id.trim()) return [id.trim()];
  }

  const bulk = pull.stampIds ?? pull.stamp_ids;
  if (Array.isArray(bulk)) {
    return bulk
      .filter(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0,
      )
      .map((value) => value.trim());
  }

  const stamps = pull.stamps;
  if (Array.isArray(stamps)) {
    return stamps.flatMap((entry) => {
      if (typeof entry === "string" && entry.trim()) return [entry.trim()];
      if (entry && typeof entry === "object") {
        const id = (entry as { id?: unknown }).id;
        if (typeof id === "string" && id.trim()) return [id.trim()];
      }
      return [];
    });
  }

  return [];
}
