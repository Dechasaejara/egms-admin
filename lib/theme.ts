export const THEME_COOKIE = "egms_theme";
export const THEME_COLOR_COOKIE = "egms_theme_color";
export const THEME_PRIMARY_COOKIE = "egms_theme_primary";
export const THEME_SECONDARY_COOKIE = "egms_theme_secondary";
export const THEME_ACCENT_COOKIE = "egms_theme_accent";
export const THEME_FONT_COOKIE = "egms_theme_font";

export const DEFAULT_PRIMARY = "#6c5ce7";
export const DEFAULT_SECONDARY = "#8b7cf6";
export const DEFAULT_ACCENT = "#f4b917";

export const FONTS = ["inter", "source", "nunito", "manrope", "dm"] as const;

export type ThemeFont = (typeof FONTS)[number];

export const DEFAULT_FONT: ThemeFont = "inter";

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export type ThemePalette = {
  primary: string;
  secondary: string;
  accent: string;
};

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

export const THEMES = ["light", "dark", "colored"] as const;

export type Theme = (typeof THEMES)[number];

export const DEFAULT_THEME: Theme = "light";

export function isTheme(value: string | undefined | null): value is Theme {
  return value === "light" || value === "dark" || value === "colored";
}
