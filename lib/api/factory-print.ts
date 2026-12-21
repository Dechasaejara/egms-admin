import "server-only";
import { apiRequest } from "@/lib/api/client";
import type { FactoryDevice, PrintReconciliation } from "@/lib/api/types";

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
