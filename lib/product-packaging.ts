import type { PackagingLevel } from "@/lib/api/types";
import { PACKAGING_LEVELS } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

const LEVEL_LABEL_KEYS: Record<PackagingLevel, string> = {
  UNIT: "catalog.levelUnit",
  PRIMARY_PACKAGE: "catalog.levelPrimaryPackage",
  CASE: "catalog.levelCase",
  CARTON: "catalog.levelCarton",
  PALLET: "catalog.levelPallet",
  MASTER_CARTON: "catalog.levelMasterCarton",
  OTHER: "catalog.levelOther",
};

export { PACKAGING_LEVELS };

export function packLevelLabel(locale: Locale, level: string) {
  const key = LEVEL_LABEL_KEYS[level as PackagingLevel];
  return key ? t(locale, key) : level;
}

export function packagingLevelOptions(locale: Locale) {
  return PACKAGING_LEVELS.map((level) => ({
    value: level,
    label: packLevelLabel(locale, level),
  }));
}
