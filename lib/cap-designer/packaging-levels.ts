import { PACKAGING_LEVELS, type PackagingLevel } from "@/lib/api/types";
import { packLevelLabel } from "@/lib/product-packaging";
import type { Locale } from "@/lib/i18n";

/** Levels shown in cap artwork designer (closure + common outer packs). */
export const CAP_DESIGNER_PACKAGING_LEVELS: PackagingLevel[] = [
  "UNIT",
  "PRIMARY_PACKAGE",
  "CASE",
  "CARTON",
  "MASTER_CARTON",
];

export function capDesignerPackagingOptions(
  locale: Locale,
  productLevels: string[] | undefined,
) {
  const allowed = new Set(
    productLevels?.length
      ? productLevels.filter((level) =>
          CAP_DESIGNER_PACKAGING_LEVELS.includes(level as PackagingLevel),
        )
      : CAP_DESIGNER_PACKAGING_LEVELS,
  );
  if (allowed.size === 0) {
    for (const level of CAP_DESIGNER_PACKAGING_LEVELS) allowed.add(level);
  }
  return [...allowed].map((level) => ({
    value: level,
    label: packLevelLabel(locale, level),
  }));
}

export function resolveDefaultPackagingLevel(productLevels: string[] | undefined) {
  if (!productLevels?.length) return "UNIT";
  const preferred = ["UNIT", "PRIMARY_PACKAGE", "CASE", "CARTON", "MASTER_CARTON"];
  for (const level of preferred) {
    if (productLevels.includes(level)) return level;
  }
  return productLevels[0] ?? "UNIT";
}

export { PACKAGING_LEVELS };
