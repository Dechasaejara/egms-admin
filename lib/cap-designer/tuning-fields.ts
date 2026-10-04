export type CapTuningKey =
  | "qrSize"
  | "qrOffsetY"
  | "companyNameSize"
  | "companySpacing"
  | "companyRadius"
  | "authoritySize"
  | "authoritySpacing"
  | "authorityRadius"
  | "productNameSize"
  | "productOffsetY"
  | "expirySize"
  | "expiryOffsetY"
  | "uiIdSize"
  | "uiIdOffsetY"
  | "strokeWidth"
  | "morLogoScale"
  | "companyLogoScale"
  | "stickerRadius"
  | "stickerSplit";

export type CapTuningLimit = {
  min: number;
  max: number;
  step: number;
  unit?: string;
  decimals?: number;
};

export const CAP_TUNING_LIMITS: Record<CapTuningKey, CapTuningLimit> = {
  qrSize: { min: 70, max: 150, step: 1, unit: "px" },
  qrOffsetY: { min: -40, max: 40, step: 1, unit: "px" },
  companyNameSize: { min: 8, max: 28, step: 1, unit: "px" },
  companySpacing: { min: 0, max: 10, step: 0.5, unit: "px", decimals: 1 },
  companyRadius: { min: 110, max: 185, step: 1, unit: "px" },
  authoritySize: { min: 8, max: 26, step: 1, unit: "px" },
  authoritySpacing: { min: 0, max: 10, step: 0.5, unit: "px", decimals: 1 },
  authorityRadius: { min: 110, max: 185, step: 1, unit: "px" },
  productNameSize: { min: 8, max: 24, step: 1, unit: "px" },
  productOffsetY: { min: -30, max: 30, step: 1, unit: "px" },
  expirySize: { min: 8, max: 20, step: 1, unit: "px" },
  expiryOffsetY: { min: -30, max: 30, step: 1, unit: "px" },
  uiIdSize: { min: 6, max: 18, step: 1, unit: "px" },
  uiIdOffsetY: { min: -20, max: 20, step: 1, unit: "px" },
  strokeWidth: { min: 1, max: 6, step: 0.5, unit: "px", decimals: 1 },
  morLogoScale: { min: 60, max: 140, step: 1, unit: "%" },
  companyLogoScale: { min: 60, max: 140, step: 1, unit: "%" },
  stickerRadius: { min: 0, max: 24, step: 1, unit: "px" },
  stickerSplit: { min: 140, max: 240, step: 1, unit: "px" },
};

export function clampTuning(key: CapTuningKey, value: number) {
  const { min, max, step, decimals = 0 } = CAP_TUNING_LIMITS[key];
  const snapped = Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step + min;
  const factor = 10 ** decimals;
  return Math.round(snapped * factor) / factor;
}

export function formatTuningValue(key: CapTuningKey, value: number) {
  const { decimals = 0, unit } = CAP_TUNING_LIMITS[key];
  const rounded = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  return unit ? `${rounded} ${unit}` : rounded;
}

export function capTuningLabelKey(key: CapTuningKey) {
  return `designer.tuning.${key}` as const;
}

export type CapTuningGroup = {
  titleKey: `designer.${string}` | "designer.inspectorTransform";
  keys: CapTuningKey[];
};
