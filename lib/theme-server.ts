import "server-only";

import { cookies } from "next/headers";
import { unstable_noStore as noStore } from "next/cache";
import {
  DEFAULT_DESIGN_STYLE,
  DESIGN_STYLE_COOKIE,
  isDesignStyle,
  type DesignStyle,
} from "@/lib/design-style";
import {
  colorPresetFromPalette,
  DEFAULT_ACCENT,
  DEFAULT_COLOR_PRESET,
  DEFAULT_FONT,
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
  DEFAULT_THEME,
  isColorPreset,
  isNamedColorPreset,
  isThemeFont,
  normalizeTheme,
  normalizeThemeColor,
  paletteFromPreset,
  THEME_ACCENT_COOKIE,
  THEME_COLOR_COOKIE,
  THEME_COLOR_PRESET_COOKIE,
  THEME_COOKIE,
  THEME_FONT_COOKIE,
  THEME_PRIMARY_COOKIE,
  THEME_SECONDARY_COOKIE,
  type ColorPresetId,
  type Theme,
  type ThemeFont,
  type ThemePalette,
} from "@/lib/theme";

function readPalette(jar: Awaited<ReturnType<typeof cookies>>): ThemePalette {
  const legacyPrimary = jar.get(THEME_COLOR_COOKIE)?.value;
  return {
    primary: normalizeThemeColor(
      jar.get(THEME_PRIMARY_COOKIE)?.value ?? legacyPrimary,
      DEFAULT_PRIMARY,
    ),
    secondary: normalizeThemeColor(jar.get(THEME_SECONDARY_COOKIE)?.value, DEFAULT_SECONDARY),
    accent: normalizeThemeColor(jar.get(THEME_ACCENT_COOKIE)?.value, DEFAULT_ACCENT),
  };
}

export async function getTheme(): Promise<Theme> {
  noStore();
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return normalizeTheme(value ?? DEFAULT_THEME);
}

export async function getThemePalette(): Promise<ThemePalette> {
  noStore();
  const jar = await cookies();
  const presetValue = jar.get(THEME_COLOR_PRESET_COOKIE)?.value;
  if (isNamedColorPreset(presetValue)) return paletteFromPreset(presetValue);
  if (presetValue === "custom" || jar.get(THEME_PRIMARY_COOKIE)?.value) {
    return readPalette(jar);
  }
  return paletteFromPreset(DEFAULT_COLOR_PRESET);
}

export async function getColorPreset(): Promise<ColorPresetId> {
  noStore();
  const jar = await cookies();
  const presetValue = jar.get(THEME_COLOR_PRESET_COOKIE)?.value;
  if (isColorPreset(presetValue)) return presetValue;
  return colorPresetFromPalette(readPalette(jar));
}

export async function getThemeFont(): Promise<ThemeFont> {
  noStore();
  const value = (await cookies()).get(THEME_FONT_COOKIE)?.value;
  return isThemeFont(value) ? value : DEFAULT_FONT;
}

export async function getDesignStyle(): Promise<DesignStyle> {
  noStore();
  const value = (await cookies()).get(DESIGN_STYLE_COOKIE)?.value;
  return isDesignStyle(value) ? value : DEFAULT_DESIGN_STYLE;
}
