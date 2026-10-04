import "server-only";

import { cookies } from "next/headers";
import { unstable_noStore as noStore } from "next/cache";
import {
  DEFAULT_ACCENT,
  DEFAULT_FONT,
  DEFAULT_PRIMARY,
  DEFAULT_SECONDARY,
  DEFAULT_THEME,
  isTheme,
  isThemeFont,
  normalizeThemeColor,
  THEME_ACCENT_COOKIE,
  THEME_COLOR_COOKIE,
  THEME_COOKIE,
  THEME_FONT_COOKIE,
  THEME_PRIMARY_COOKIE,
  THEME_SECONDARY_COOKIE,
  type Theme,
  type ThemeFont,
  type ThemePalette,
} from "@/lib/theme";

export async function getTheme(): Promise<Theme> {
  noStore();
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : DEFAULT_THEME;
}

export async function getThemePalette(): Promise<ThemePalette> {
  noStore();
  const jar = await cookies();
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

export async function getThemeFont(): Promise<ThemeFont> {
  noStore();
  const value = (await cookies()).get(THEME_FONT_COOKIE)?.value;
  return isThemeFont(value) ? value : DEFAULT_FONT;
}
