import type { AdminReferenceRow } from "@/lib/api/types";

export function referenceRowName(item: AdminReferenceRow) {
  return {
    en: item.nameEn || item.name || item.code,
    am: item.nameAm || item.nativeName,
  };
}

export function referenceParentId(
  item: AdminReferenceRow,
  field?: "regionId" | "zoneId" | "woredaId",
) {
  if (!field) return undefined;
  return item[field];
}

export function categoryName(item: AdminReferenceRow) {
  return {
    en: item.nameEn || item.name || item.code,
    am: item.nameAm || item.nativeName,
  };
}
