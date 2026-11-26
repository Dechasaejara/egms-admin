import { DEFAULT_INK_COLOR, DEFAULT_STAMP_BG, type CanvasBgMode } from "@/lib/cap-designer/print-tokens";
import type { CapDiameterPresetId, StickerSizePresetId } from "@/lib/cap-designer/physical-size";
import type { StampMarkLayout } from "@/lib/cap-designer/stamp-mark-layout";

export const ARTWORK_FORMATS = ["cap", "sticker"] as const;
export type ArtworkFormat = (typeof ARTWORK_FORMATS)[number];

export const MOR_LOGO_PRESETS = ["ethiopia_seal", "mor_emblem", "custom"] as const;
export const PROD_LOGO_PRESETS = ["brewery_star", "wheat_badge", "custom"] as const;
export const DOT_DENSITIES = [6, 5, 4] as const;
export const DOT_SHAPES = ["circle", "square"] as const;

export type MorLogoPreset = (typeof MOR_LOGO_PRESETS)[number];
export type ProdLogoPreset = (typeof PROD_LOGO_PRESETS)[number];
export type DotDensity = (typeof DOT_DENSITIES)[number];
export type DotShape = (typeof DOT_SHAPES)[number];

export type CapDesignState = {
  format: ArtworkFormat;
  inkColor: string;
  strokeWidth: number;
  stampBgColor: string;
  stampBgTransparent: boolean;
  canvasBg: CanvasBgMode;

  companyName: string;
  companyFont: string;
  companyWeight: string;
  companyNameSize: number;
  companySpacing: number;
  companyRadius: number;
  showCompanyName: boolean;

  authorityName: string;
  authorityFont: string;
  authorityWeight: string;
  authoritySize: number;
  authoritySpacing: number;
  authorityRadius: number;
  showAuthority: boolean;

  productName: string;
  productFont: string;
  productWeight: string;
  productNameSize: number;
  productOffsetY: number;
  showProductName: boolean;

  expiryDate: string;
  expirySize: number;
  expiryOffsetY: number;
  showExpiry: boolean;

  stampUid: string;
  qrSize: number;
  qrOffsetY: number;
  stampMarkLayout: StampMarkLayout;
  showQr: boolean;

  uiId: string;
  uiIdFont: string;
  uiIdWeight: string;
  uiIdSize: number;
  uiIdOffsetY: number;
  showUiId: boolean;

  dotCode: string;
  dotBitsBase64: string;
  dotMarkPitchMm: number;
  dotDensity: DotDensity;
  dotShape: DotShape;
  showDotCode: boolean;

  morLogoPreset: MorLogoPreset;
  morLogoDataUrl: string;
  morLogoScale: number;
  showMorLogo: boolean;

  companyLogoPreset: ProdLogoPreset;
  companyLogoDataUrl: string;
  companyLogoScale: number;
  showCompanyLogo: boolean;

  stickerRadius: number;
  stickerSplit: number;

  capDiameterPreset: CapDiameterPresetId;
  capDiameterMm: number;
  stickerSizePreset: StickerSizePresetId;
  stickerWidthMm: number;
  stickerHeightMm: number;
};

export const DEFAULT_CAP_DESIGN: CapDesignState = {
  format: "cap",
  inkColor: DEFAULT_INK_COLOR,
  strokeWidth: 2.5,
  stampBgColor: DEFAULT_STAMP_BG,
  stampBgTransparent: false,
  canvasBg: "light",

  companyName: "GREAT RIFT BREWERIES",
  companyFont: "Montserrat",
  companyWeight: "700",
  companyNameSize: 14,
  companySpacing: 2,
  companyRadius: 162,
  showCompanyName: true,

  authorityName: "MINISTRY OF REVENUE",
  authorityFont: "Inter",
  authorityWeight: "700",
  authoritySize: 13,
  authoritySpacing: 2,
  authorityRadius: 162,
  showAuthority: true,

  productName: "PREMIUM LAGER 500ML",
  productFont: "Inter",
  productWeight: "800",
  productNameSize: 14,
  productOffsetY: 0,
  showProductName: true,

  expiryDate: "EXP: 2027-11-20",
  expirySize: 12,
  expiryOffsetY: 0,
  showExpiry: true,

  stampUid: "",
  qrSize: 100,
  qrOffsetY: 0,
  stampMarkLayout: "nested_dot_emphasis",
  showQr: true,

  uiId: "",
  uiIdFont: "JetBrains Mono",
  uiIdWeight: "700",
  uiIdSize: 10,
  uiIdOffsetY: 0,
  showUiId: true,

  dotCode: "",
  dotBitsBase64: "",
  dotMarkPitchMm: 0.25,
  dotDensity: 5,
  dotShape: "circle",
  showDotCode: true,

  morLogoPreset: "ethiopia_seal",
  morLogoDataUrl: "",
  morLogoScale: 100,
  showMorLogo: true,

  companyLogoPreset: "brewery_star",
  companyLogoDataUrl: "",
  companyLogoScale: 100,
  showCompanyLogo: true,

  stickerRadius: 8,
  stickerSplit: 180,

  capDiameterPreset: "30",
  capDiameterMm: 30,
  stickerSizePreset: "w35_h15",
  stickerWidthMm: 35,
  stickerHeightMm: 15,
};

export const DEFAULT_STICKER_DESIGN: CapDesignState = {
  ...DEFAULT_CAP_DESIGN,
  format: "sticker",
  authoritySize: 18,
  productNameSize: 16,
  stickerRadius: 8,
  stickerSplit: 180,
};

export function applyArtworkFormat(
  state: CapDesignState,
  format: ArtworkFormat,
): CapDesignState {
  return { ...state, format };
}
