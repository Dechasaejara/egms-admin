import { PRINT_INK_PRESETS } from "@/lib/cap-designer/print-tokens";
import {
  DEFAULT_CAP_DESIGN,
  DEFAULT_STICKER_DESIGN,
  type ArtworkFormat,
  type CapDesignState,
} from "@/lib/cap-designer/types";

export const DESIGNER_PRESET_IDS = [
  "cap_spirits",
  "cap_water",
  "sticker_tobacco",
  "sticker_pharma",
] as const;

export type DesignerPresetId = (typeof DESIGNER_PRESET_IDS)[number];

type PresetPatch = Partial<CapDesignState> & { format: ArtworkFormat };

const PRESETS: Record<DesignerPresetId, PresetPatch> = {
  cap_spirits: {
    format: "cap",
    companyName: "GREAT RIFT BREWERIES",
    companyFont: "Montserrat",
    companyWeight: "700",
    companyNameSize: 14,
    companySpacing: 2,
    authorityName: "MINISTRY OF REVENUE",
    authorityFont: "Inter",
    authorityWeight: "700",
    authoritySize: 13,
    productName: "PREMIUM LAGER 500ML",
    productNameSize: 14,
    expiryDate: "EXP: 2027-11-20",
    stampUid: "EGMS-ETH-2026-984201938",
    uiId: "UIID-8839210492",
    dotCode: "DC-883921",
    inkColor: PRINT_INK_PRESETS[0].color,
    companyLogoPreset: "brewery_star",
  },
  cap_water: {
    format: "cap",
    companyName: "ABYSSINIA WATER CO.",
    companyFont: "Oswald",
    companyWeight: "600",
    companyNameSize: 15,
    companySpacing: 1.5,
    authorityName: "MINISTRY OF REVENUE",
    authorityFont: "Inter",
    authorityWeight: "700",
    authoritySize: 12,
    productName: "NATURAL SPRING 0.5L",
    productNameSize: 13,
    expiryDate: "EXP: 2028-05-12",
    stampUid: "EGMS-WAT-2026-004921",
    uiId: "UIID-1092830049",
    dotCode: "DC-109283",
    inkColor: PRINT_INK_PRESETS[1].color,
    companyLogoPreset: "wheat_badge",
  },
  sticker_tobacco: {
    format: "sticker",
    companyName: "NATIONAL TOBACCO CO",
    companyFont: "Montserrat",
    companyWeight: "800",
    companyNameSize: 15,
    authorityName: "MINISTRY OF REVENUE",
    authorityFont: "Inter",
    authorityWeight: "800",
    authoritySize: 18,
    productName: "CLASSIC FILTER 20s",
    productNameSize: 16,
    expiryDate: "EXP: 2029-01-01",
    stampUid: "EGMS-TOB-2026-771029",
    uiId: "UIID-9920117710",
    dotCode: "DC-992011",
    inkColor: PRINT_INK_PRESETS[2].color,
    stickerRadius: 6,
    companyLogoPreset: "brewery_star",
  },
  sticker_pharma: {
    format: "sticker",
    companyName: "MEDICARE PHARMA",
    companyFont: "Space Grotesk",
    companyWeight: "700",
    companyNameSize: 14,
    authorityName: "MINISTRY OF REVENUE",
    authorityFont: "Inter",
    authorityWeight: "700",
    authoritySize: 17,
    productName: "AMOXICILLIN 500MG",
    productNameSize: 15,
    expiryDate: "EXP: 2026-09-15",
    stampUid: "EGMS-PHA-2026-339201",
    uiId: "UIID-4401923392",
    dotCode: "DC-440192",
    inkColor: PRINT_INK_PRESETS[3].color,
    stickerRadius: 8,
    companyLogoPreset: "wheat_badge",
  },
};

export function applyDesignerPreset(
  state: CapDesignState,
  presetId: DesignerPresetId,
): CapDesignState {
  const preset = PRESETS[presetId];
  const base = preset.format === "sticker" ? DEFAULT_STICKER_DESIGN : DEFAULT_CAP_DESIGN;
  return {
    ...base,
    ...state,
    ...preset,
  };
}

export function inferDesignerPreset(state: CapDesignState): DesignerPresetId {
  if (state.format === "sticker") {
    return state.inkColor === PRINT_INK_PRESETS[3].color ? "sticker_pharma" : "sticker_tobacco";
  }
  return state.inkColor === PRINT_INK_PRESETS[1].color ? "cap_water" : "cap_spirits";
}
