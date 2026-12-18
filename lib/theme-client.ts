"use client";

import { DESIGN_STYLE_COOKIE, type DesignStyle } from "@/lib/design-style";
import {
  paletteFromPreset,
  themeColorVars,
  THEME_ACCENT_COOKIE,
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

const MAX_AGE = 60 * 60 * 24 * 365;

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax`;
}

export function writeThemeCookie(theme: Theme) {
  writeCookie(THEME_COOKIE, theme);
}

export function writeThemePaletteCookie(palette: ThemePalette) {
  writeCookie(THEME_PRIMARY_COOKIE, palette.primary);
  writeCookie(THEME_SECONDARY_COOKIE, palette.secondary);
  writeCookie(THEME_ACCENT_COOKIE, palette.accent);
}

export function writeColorPresetCookie(preset: ColorPresetId, palette?: ThemePalette) {
  writeCookie(THEME_COLOR_PRESET_COOKIE, preset);
  writeThemePaletteCookie(palette ?? paletteFromPreset(preset));
}

export function writeThemeFontCookie(font: ThemeFont) {
  writeCookie(THEME_FONT_COOKIE, font);
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

export function applyThemePalette(palette: ThemePalette) {
  const vars = themeColorVars(palette);
  for (const [name, value] of Object.entries(vars)) {
    document.documentElement.style.setProperty(name, value);
  }
}

export function applyColorPreset(preset: ColorPresetId, palette?: ThemePalette) {
  const next = palette ?? paletteFromPreset(preset);
  document.documentElement.dataset.colorPreset = preset;
  applyThemePalette(next);
}

export function applyThemeFont(font: ThemeFont) {
  document.documentElement.dataset.font = font;
}

export function writeDesignStyleCookie(style: DesignStyle) {
  writeCookie(DESIGN_STYLE_COOKIE, style);
}

export function applyDesignStyle(style: DesignStyle) {
  document.documentElement.dataset.designStyle = style;
}
