import type { MaintenanceTag, ProductionLineBoardRow } from "@/lib/api/types";

export function resolveMaintenanceTag(
  row: Pick<ProductionLineBoardRow, "maintenanceTag" | "changeoverTag">,
): MaintenanceTag | null | undefined {
  return row.maintenanceTag ?? row.changeoverTag;
}
