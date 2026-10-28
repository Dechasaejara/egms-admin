import {
  COLOR_PRESET_IDS,
  FONTS,
  THEMES,
  type NamedColorPresetId,
  type ThemeFont,
  type ThemePalette,
} from "@/lib/theme";

export { COLOR_PRESET_IDS, FONTS, THEMES };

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
