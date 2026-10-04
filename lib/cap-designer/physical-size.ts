import type { CapDesignState } from "@/lib/cap-designer/types";

export const CAP_DIAMETER_PRESET_IDS = ["26", "28", "30", "32", "38", "custom"] as const;
export type CapDiameterPresetId = (typeof CAP_DIAMETER_PRESET_IDS)[number];

export const STICKER_SIZE_PRESET_IDS = ["w35_h15", "w40_h20", "w50_h25", "w60_h30", "custom"] as const;
export type StickerSizePresetId = (typeof STICKER_SIZE_PRESET_IDS)[number];

export const CAP_DIAMETER_MM: Record<Exclude<CapDiameterPresetId, "custom">, number> = {
  "26": 26,
  "28": 28,
  "30": 30,
  "32": 32,
  "38": 38,
};

export const STICKER_SIZE_MM: Record<
  Exclude<StickerSizePresetId, "custom">,
  { widthMm: number; heightMm: number }
> = {
  w35_h15: { widthMm: 35, heightMm: 15 },
  w40_h20: { widthMm: 40, heightMm: 20 },
  w50_h25: { widthMm: 50, heightMm: 25 },
  w60_h30: { widthMm: 60, heightMm: 30 },
};

export const CAP_DIAMETER_LIMITS = { min: 22, max: 42, step: 0.5 };
export const STICKER_WIDTH_LIMITS = { min: 20, max: 80, step: 0.5 };
export const STICKER_HEIGHT_LIMITS = { min: 10, max: 50, step: 0.5 };

export function clampCapDiameterMm(value: number) {
  const { min, max, step } = CAP_DIAMETER_LIMITS;
  const snapped = Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step + min;
  return Math.round(snapped * 10) / 10;
}

export function clampStickerWidthMm(value: number) {
  const { min, max, step } = STICKER_WIDTH_LIMITS;
  const snapped = Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step + min;
  return Math.round(snapped * 10) / 10;
}

export function clampStickerHeightMm(value: number) {
  const { min, max, step } = STICKER_HEIGHT_LIMITS;
  const snapped = Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step + min;
  return Math.round(snapped * 10) / 10;
}

export function inferCapDiameterPreset(mm: number): CapDiameterPresetId {
  const key = String(mm) as Exclude<CapDiameterPresetId, "custom">;
  if (key in CAP_DIAMETER_MM && CAP_DIAMETER_MM[key] === mm) return key;
  return "custom";
}

export function inferStickerSizePreset(widthMm: number, heightMm: number): StickerSizePresetId {
  for (const id of STICKER_SIZE_PRESET_IDS) {
    if (id === "custom") continue;
    const size = STICKER_SIZE_MM[id];
    if (size.widthMm === widthMm && size.heightMm === heightMm) return id;
  }
  return "custom";
}

export function resolvePhysicalSize(state: CapDesignState) {
  if (state.format === "sticker") {
    return {
      widthMm: state.stickerWidthMm,
      heightMm: state.stickerHeightMm,
    };
  }
  return {
    diameterMm: state.capDiameterMm,
    widthMm: state.capDiameterMm,
    heightMm: state.capDiameterMm,
  };
}

export function previewAspectRatio(state: CapDesignState) {
  if (state.format === "sticker") {
    return `${state.stickerWidthMm} / ${state.stickerHeightMm}`;
  }
  return "1 / 1";
}

export function formatPhysicalSizeLabel(state: CapDesignState) {
  if (state.format === "sticker") {
    return `${state.stickerWidthMm} × ${state.stickerHeightMm} mm`;
  }
  return `Ø ${state.capDiameterMm} mm`;
}

export function patchCapDiameterPreset(preset: CapDiameterPresetId): Partial<CapDesignState> {
  if (preset === "custom") {
    return { capDiameterPreset: "custom" };
  }
  return {
    capDiameterPreset: preset,
    capDiameterMm: CAP_DIAMETER_MM[preset],
  };
}

export function patchStickerSizePreset(preset: StickerSizePresetId): Partial<CapDesignState> {
  if (preset === "custom") {
    return { stickerSizePreset: "custom" };
  }
  const size = STICKER_SIZE_MM[preset];
  return {
    stickerSizePreset: preset,
    stickerWidthMm: size.widthMm,
    stickerHeightMm: size.heightMm,
  };
}
