import "server-only";
import { listAdminReference } from "@/lib/api/admin";
import type { AdminReferenceResource, AdminReferenceRow } from "@/lib/api/types";

export async function findAdminReferenceRow(
  token: string,
  resource: AdminReferenceResource,
  id: string,
): Promise<AdminReferenceRow | undefined> {
  const rows = await listAdminReference(token, resource);
  return rows.find((row) => row.id === id);
}

export function filterReferenceChildren(
  rows: AdminReferenceRow[],
  parentField: "regionId" | "zoneId" | "woredaId",
  parentId: string,
) {
  return rows.filter((row) => row[parentField] === parentId);
}
