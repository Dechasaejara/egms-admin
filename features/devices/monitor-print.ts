import type { DeviceMonitorPrintStats } from "@/lib/api/types";

/** Wave 2 — docs/wave 2/24-device-monitor (2).md */
export type MonitorPrintCodes = {
  acceptedToday?: number;
  acceptedAllTime?: number;
  rejected?: number;
  returnedToPool?: number;
  inProgress?: number;
  lineQueue?: number;
};

export type MonitorPrintBatches = {
  timedOut?: number;
};

export type MonitorPrintRun = {
  active?: boolean | null;
  request?: string | null;
};

const zeroCodes: MonitorPrintCodes = {
  acceptedToday: 0,
  acceptedAllTime: 0,
  rejected: 0,
  returnedToPool: 0,
  inProgress: 0,
  lineQueue: 0,
};

function hasLegacyPrintCounts(print: DeviceMonitorPrintStats) {
  return (
    print.acceptedToday != null ||
    print.acceptedAllTime != null ||
    print.rejected != null ||
    print.returnedToPool != null ||
    print.inProgress != null ||
    print.lineQueue != null ||
    print.timedOut != null ||
    print.expired != null ||
    print.failed != null
  );
}

/** True when the gateway sent a `print` block (zeros are valid counts; omit is not). */
export function hasMonitorPrintBlock(print?: DeviceMonitorPrintStats): boolean {
  if (!print || typeof print !== "object") return false;
  return (
    print.codes != null ||
    print.batches != null ||
    print.run != null ||
    (Array.isArray(print.recentPulls) && print.recentPulls.length > 0) ||
    hasLegacyPrintCounts(print)
  );
}

function normalizeRunRequest(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of ["status", "state", "command", "request"] as const) {
      const candidate = record[key];
      if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    }
  }
  return null;
}

/** Accept nested `print.codes` (wave 2) or legacy flat fields on `print`. */
export function monitorPrintCodes(print?: DeviceMonitorPrintStats): MonitorPrintCodes | null {
  if (!hasMonitorPrintBlock(print) || !print) return null;
  if (print.codes) {
    return { ...zeroCodes, ...print.codes };
  }
  return {
    acceptedToday: print.acceptedToday ?? 0,
    acceptedAllTime: print.acceptedAllTime ?? 0,
    rejected: print.rejected ?? 0,
    returnedToPool: print.returnedToPool ?? 0,
    inProgress: print.inProgress ?? 0,
    lineQueue: print.lineQueue ?? 0,
  };
}

export function monitorPrintBatches(print?: DeviceMonitorPrintStats): MonitorPrintBatches | null {
  if (!hasMonitorPrintBlock(print) || !print) return null;
  if (print.batches) return { timedOut: print.batches.timedOut ?? 0 };
  const legacy = Number(print.expired ?? 0) + Number(print.failed ?? 0);
  return { timedOut: print.timedOut ?? (legacy > 0 ? legacy : 0) };
}

export function monitorPrintRun(print?: DeviceMonitorPrintStats): MonitorPrintRun | undefined {
  if (!print?.run) return undefined;
  return {
    active: print.run.active ?? null,
    request: normalizeRunRequest(print.run.request),
  };
}

export function monitorRecentPulls(print?: DeviceMonitorPrintStats): unknown[] {
  return Array.isArray(print?.recentPulls) ? print.recentPulls : [];
}

export function monitorCodesInProgress(print?: DeviceMonitorPrintStats): number | null {
  if (!hasMonitorPrintBlock(print)) return null;
  return Number(monitorPrintCodes(print)?.inProgress ?? 0);
}
