export const THEME_COOKIE = "egms_theme";
export const THEME_COLOR_COOKIE = "egms_theme_color";
export const THEME_COLOR_PRESET_COOKIE = "egms_theme_color_preset";
export const THEME_PRIMARY_COOKIE = "egms_theme_primary";
export const THEME_SECONDARY_COOKIE = "egms_theme_secondary";
export const THEME_ACCENT_COOKIE = "egms_theme_accent";
export const THEME_FONT_COOKIE = "egms_theme_font";

/** Default from the Ministry of Revenues logo: blue ring, silver field, gold mark. */
export const DEFAULT_PRIMARY = "#016bc4";
export const DEFAULT_SECONDARY = "#bac2cc";
export const DEFAULT_ACCENT = "#fdbe03";

export const FONTS = ["inter", "source", "nunito", "manrope", "dm"] as const;

export type ThemeFont = (typeof FONTS)[number];

export const DEFAULT_FONT: ThemeFont = "inter";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export type ThemePalette = {
  primary: string;
  secondary: string;
  accent: string;
};

export const COLOR_PRESETS = {
  /** Default preset. The id stays `forest` so an existing default cookie uses these logo colors. */
  forest: {
    primary: "#016bc4",
    secondary: "#bac2cc",
    accent: "#fdbe03",
  },
  violet: {
    primary: "#5b4cdb",
    secondary: "#8b7cf6",
    accent: "#f0b429",
  },
  ocean: {
    primary: "#1d4ed8",
    secondary: "#38bdf8",
    accent: "#f59e0b",
  },
} as const satisfies Record<string, ThemePalette>;

export const COLOR_PRESET_IDS = ["forest", "violet", "ocean"] as const;

export type NamedColorPresetId = (typeof COLOR_PRESET_IDS)[number];
export type ColorPresetId = NamedColorPresetId | "custom";

export const DEFAULT_COLOR_PRESET: NamedColorPresetId = "forest";

export function isNamedColorPreset(value: string | undefined | null): value is NamedColorPresetId {
  return value === "forest" || value === "violet" || value === "ocean";
}

export function isColorPreset(value: string | undefined | null): value is ColorPresetId {
  return isNamedColorPreset(value) || value === "custom";
}

export function paletteFromPreset(id: ColorPresetId): ThemePalette {
  if (id === "custom") return { ...COLOR_PRESETS[DEFAULT_COLOR_PRESET] };
  return { ...COLOR_PRESETS[id] };
}

export function normalizeThemeColor(value: string | undefined | null, fallback: string) {
  if (!value) return fallback;
  const hex = value.startsWith("#") ? value : `#${value}`;
  return HEX_COLOR.test(hex) ? hex.toLowerCase() : fallback;
}

export function isThemeFont(value: string | undefined | null): value is ThemeFont {
  return value === "inter" || value === "source" || value === "nunito" || value === "manrope" || value === "dm";
}

function channel(hex: string, shift: number) {
  const parsed = Number.parseInt(hex.slice(1), 16);
  const mix = (part: number) =>
    Math.max(0, Math.min(255, Math.round(part + (shift - part) * 0.28)));
  const red = mix((parsed >> 16) & 255);
  const green = mix((parsed >> 8) & 255);
  const blue = mix(parsed & 255);
  return `#${[red, green, blue].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

export function themeColorVars(palette: ThemePalette) {
  return {
    "--primary": palette.primary,
    "--primary-dark": channel(palette.primary, 0),
    "--primary-light": channel(palette.primary, 255),
    "--secondary": palette.secondary,
    "--accent": palette.accent,
  } as const;
}

function palettesEqual(a: ThemePalette, b: ThemePalette) {
  return a.primary === b.primary && a.secondary === b.secondary && a.accent === b.accent;
}

export function colorPresetFromPalette(palette: ThemePalette): ColorPresetId {
  for (const id of COLOR_PRESET_IDS) {
    if (palettesEqual(palette, COLOR_PRESETS[id])) return id;
  }
  return "custom";
}

export const THEMES = ["light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = "light";

export function isTheme(value: string | undefined | null): value is Theme {
  return value === "light" || value === "dark";
}

export function normalizeTheme(value: string | undefined | null): Theme {
  if (value === "colored") return "light";
  return isTheme(value) ? value : DEFAULT_THEME;
}
