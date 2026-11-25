import "server-only";
import { listDeviceMonitorPage } from "@/lib/api/device-monitor";
import type { DeviceMonitorRow } from "@/lib/api/types";

export function printerOnLine(row: DeviceMonitorRow, productionLineId: string) {
  return row.productionLines?.some((line) => line.id === productionLineId) ?? false;
}

export function lineMembership(
  row: DeviceMonitorRow,
  productionLineId: string,
) {
  return row.productionLines?.find((line) => line.id === productionLineId);
}

export async function listFacilityPrinters(token: string, facilityId: string) {
  const page = await listDeviceMonitorPage(token, {
    facilityId,
    type: "PRINTER",
    limit: 100,
    sortBy: "deviceCode",
    sortOrder: "asc",
  });
  return page.data;
}

export async function listPrintersOnLine(
  token: string,
  facilityId: string,
  productionLineId: string,
) {
  const printers = await listFacilityPrinters(token, facilityId);
  return printers.filter((row) => printerOnLine(row, productionLineId));
}

export function linePrinterDropdownOptions(rows: DeviceMonitorRow[]) {
  return rows.map((row) => {
    const shortId = row.id.length > 12 ? `${row.id.slice(0, 8)}…` : row.id;
    const label = row.deviceCode ? `${row.deviceCode} · ${shortId}` : row.id;
    return {
      value: row.id,
      label,
      searchText: `${row.deviceCode ?? ""} ${row.id} ${row.printerClass ?? ""}`.trim(),
    };
  });
}

export function isLinePullReady(
  row: DeviceMonitorRow,
  productionLineId: string,
): { ready: boolean; reasonKey?: string } {
  if (!printerOnLine(row, productionLineId)) {
    return { ready: false, reasonKey: "ops.printGateNotAttached" };
  }
  const printerClass = row.printerClass ?? (row.type === "PRINTER" ? "LINE" : "");
  if (printerClass === "HANDHELD") {
    return { ready: true };
  }
  const membership = lineMembership(row, productionLineId);
  const profile = (membership?.physicalProfileStatus ?? "").toUpperCase();
  if (profile === "APPROVED") {
    return { ready: true };
  }
  return { ready: false, reasonKey: "ops.printGateProfile" };
}
