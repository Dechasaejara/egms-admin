import type { Stamp } from "@/lib/api/types";

export const DESIGNER_STAMP_PICKER_LIMIT = 25;

/** Prefer stamps with UIDs, then cap count for the designer source dropdown. */
export function stampsForDesignerPicker(
  stamps: Stamp[],
  productId?: string,
  limit = DESIGNER_STAMP_PICKER_LIMIT,
): Stamp[] {
  const scoped = productId ? stamps.filter((row) => row.productId === productId) : stamps;
  const withUid = scoped.filter((row) => row.uid?.trim());
  const withoutUid = scoped.filter((row) => !row.uid?.trim());
  return [...withUid, ...withoutUid].slice(0, limit);
}

export function resolveDesignerStampSelection(
  stamps: Stamp[],
  stampId?: string,
  productId?: string,
): Stamp | undefined {
  if (!stampId) return undefined;
  return stamps.find((row) => row.id === stampId);
}