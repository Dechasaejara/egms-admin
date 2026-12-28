import { DESIGN_STYLES, type DesignStyle } from "@/lib/design-style";
import {
  COLOR_PRESET_IDS,
  FONTS,
  THEMES,
  type NamedColorPresetId,
  type ThemeFont,
  type ThemePalette,
} from "@/lib/theme";

export { COLOR_PRESET_IDS, DESIGN_STYLES, FONTS, THEMES };
export type { DesignStyle };

export const THEME_MODE_LABEL_KEYS = {
  light: "common.theme.light",
  dark: "common.theme.dark",
} as const;

export const COLOR_PRESET_LABEL_KEYS: Record<NamedColorPresetId, string> = {
  forest: "common.theme.presets.forest",
  violet: "common.theme.presets.violet",
  ocean: "common.theme.presets.ocean",
};

export const THEME_PALETTE_FIELDS: ReadonlyArray<{
  key: keyof ThemePalette;
  labelKey: string;
}> = [
  { key: "primary", labelKey: "common.theme.primary" },
  { key: "secondary", labelKey: "common.theme.secondary" },
  { key: "accent", labelKey: "common.theme.accent" },
];

export const THEME_FONT_LABEL_KEYS: Record<ThemeFont, string> = {
  inter: "common.theme.fonts.inter",
  source: "common.theme.fonts.source",
  nunito: "common.theme.fonts.nunito",
  manrope: "common.theme.fonts.manrope",
  dm: "common.theme.fonts.dm",
};

export const DESIGN_STYLE_LABEL_KEYS: Record<DesignStyle, string> = {
  modern: "common.theme.shellStyles.modern",
  minimalist: "common.theme.shellStyles.minimalist",
  flat: "common.theme.shellStyles.flat",
  glassmorphism: "common.theme.shellStyles.glassmorphism",
  neumorphism: "common.theme.shellStyles.neumorphism",
  neobrutalism: "common.theme.shellStyles.neobrutalism",
  clay: "common.theme.shellStyles.clay",
  bento: "common.theme.shellStyles.bento",
  editorial: "common.theme.shellStyles.editorial",
  dense: "common.theme.shellStyles.dense",
  y2k: "common.theme.shellStyles.y2k",
  aurora: "common.theme.shellStyles.aurora",
};
