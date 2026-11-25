import "server-only";
import { ApiError, apiListAll, apiRequest } from "@/lib/api/client";
import type { FactoryDevice, PrintReconciliation } from "@/lib/api/types";

export type FactoryDeviceListResult = {
  items: FactoryDevice[];
  /** GET list route missing on gateway (register/detail may still work). */
  listUnavailable?: boolean;
  /** Which list path succeeded, when catalog is available. */
  listPath?: string;
};

function normalizeFactoryDevice(raw: FactoryDevice & { deviceId?: string }): FactoryDevice | null {
  const id = raw.id ?? raw.deviceId;
  if (!id) return null;
  return {
    id,
    facilityId: raw.facilityId,
    deviceCode: raw.deviceCode,
    printerClass: raw.printerClass,
    status: raw.status,
    deviceKey: raw.deviceKey,
  };
}

const FACTORY_DEVICE_LIST_PATHS = [
  "/admin/devices",
  "/admin/factory-devices",
  "/admin/printers",
  "/factory-devices",
] as const;

async function loadFactoryDeviceList(
  token: string,
  path: string,
): Promise<FactoryDevice[] | "missing"> {
  try {
    const rows = await apiListAll<FactoryDevice & { deviceId?: string }>(path, { token });
    return rows
      .map((row) => normalizeFactoryDevice(row))
      .filter((row): row is FactoryDevice => row !== null);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
      return "missing";
    }
    throw error;
  }
}

/** Paginated GET list; Nest should expose one of FACTORY_DEVICE_LIST_PATHS (see factory-print backend doc). */
export async function queryFactoryDevices(token: string): Promise<FactoryDeviceListResult> {
  for (const path of FACTORY_DEVICE_LIST_PATHS) {
    const result = await loadFactoryDeviceList(token, path);
    if (result !== "missing") {
      return { items: result, listPath: path };
    }
  }
  return { items: [], listUnavailable: true };
}

/** @deprecated Prefer queryFactoryDevices for list-unavailable handling */
export function listFactoryDevices(token: string) {
  return apiListAll<FactoryDevice>("/admin/devices", { token });
}

export function getFactoryDevice(token: string, id: string) {
  return apiRequest<FactoryDevice>(`/admin/devices/${id}`, { token });
}

export function registerFactoryDevice(
  token: string,
  input: { facilityId: string; deviceCode: string; printerClass: string },
) {
  return apiRequest<FactoryDevice>("/admin/devices", {
    method: "POST",
    token,
    body: input,
  });
}

export function reclassifyFactoryDevice(
  token: string,
  id: string,
  printerClass: string,
) {
  return apiRequest<FactoryDevice>(`/admin/devices/${id}/reclassify`, {
    method: "POST",
    token,
    body: { printerClass },
  });
}

export function approvePhysicalProfile(token: string, id: string) {
  return apiRequest<unknown>(`/admin/physical-profiles/${id}/approve`, {
    method: "POST",
    token,
  });
}

export function openPrintPool(
  token: string,
  stampBatchId: string,
  input: { productionLineId?: string; quantity?: number },
) {
  return apiRequest<unknown>(`/stamp-batches/${stampBatchId}/print-pools`, {
    method: "POST",
    token,
    body: input,
  });
}

export function closePrintPool(token: string, poolId: string) {
  return apiRequest<unknown>(`/print-pools/${poolId}/close`, {
    method: "POST",
    token,
  });
}

export function movePrintPoolRemainder(
  token: string,
  poolId: string,
  productionLineId: string,
) {
  return apiRequest<unknown>(`/print-pools/${poolId}/move-remainder`, {
    method: "POST",
    token,
    body: { productionLineId },
  });
}

export function getPrintReconciliation(token: string, stampBatchId: string) {
  return apiRequest<PrintReconciliation>(
    `/stamp-batches/${stampBatchId}/print-reconciliation`,
    { token },
  );
}

/** Super admin — `admin:system`; wave 17 */
export function setPrintConfirmation(
  token: string,
  deviceId: string,
  required: boolean,
) {
  return apiRequest<FactoryDevice>(`/admin/devices/${deviceId}/print-confirmation`, {
    method: "POST",
    token,
    body: { required },
  });
}

export function attachLinePrinter(
  token: string,
  productionLineId: string,
  deviceId: string,
) {
  return apiRequest<unknown>(`/production-lines/${productionLineId}/printers`, {
    method: "POST",
    token,
    body: { deviceId },
  });
}

export function createLinePhysicalProfile(
  token: string,
  productionLineId: string,
  deviceId: string,
  input: { pitchMm: number; speedMPerMin: number },
) {
  return apiRequest<unknown>(
    `/production-lines/${productionLineId}/printers/${deviceId}/profiles`,
    { method: "POST", token, body: input },
  );
}

/** docs/wave 2/17-factory-print (2).md — portal start/stop (not the laser socket). */
export function postPrinterRunCommand(
  token: string,
  deviceId: string,
  command: "START" | "STOP",
) {
  return apiRequest<unknown>(`/printers/${deviceId}/run`, {
    method: "POST",
    token,
    body: { command },
  });
}
