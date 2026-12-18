"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyColorPreset,
  applyDesignStyle,
  applyTheme,
  applyThemeFont,
  writeColorPresetCookie,
  writeDesignStyleCookie,
  writeThemeCookie,
  writeThemeFontCookie,
} from "@/lib/theme-client";
import type { DesignStyle } from "@/lib/design-style";
import {
  normalizeThemeColor,
  paletteFromPreset,
  type ColorPresetId,
  type Theme,
  type ThemeFont,
  type ThemePalette,
} from "@/lib/theme";

export type ThemeContextValue = {
  theme: Theme;
  colorPreset: ColorPresetId;
  palette: ThemePalette;
  font: ThemeFont;
  designStyle: DesignStyle;
  setTheme: (theme: Theme) => void;
  setColorPreset: (preset: Exclude<ColorPresetId, "custom">) => void;
  setPaletteColor: (key: keyof ThemePalette, value: string) => void;
  setFont: (font: ThemeFont) => void;
  setDesignStyle: (style: DesignStyle) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({
  theme: initialTheme,
  colorPreset: initialColorPreset,
  palette: initialPalette,
  font: initialFont,
  designStyle: initialDesignStyle,
  children,
}: {
  theme: Theme;
  colorPreset: ColorPresetId;
  palette: ThemePalette;
  font: ThemeFont;
  designStyle: DesignStyle;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState(initialTheme);
  const [colorPreset, setColorPresetState] = useState(initialColorPreset);
  const [palette, setPaletteState] = useState(initialPalette);
  const [font, setFontState] = useState(initialFont);
  const [designStyle, setDesignStyleState] = useState(initialDesignStyle);

  useEffect(() => {
    setThemeState(initialTheme);
  }, [initialTheme]);

  useEffect(() => {
    setColorPresetState(initialColorPreset);
  }, [initialColorPreset]);

  useEffect(() => {
    setPaletteState(initialPalette);
  }, [initialPalette]);

  useEffect(() => {
    setFontState(initialFont);
  }, [initialFont]);

  useEffect(() => {
    setDesignStyleState(initialDesignStyle);
  }, [initialDesignStyle]);

  const setTheme = useCallback((next: Theme) => {
    writeThemeCookie(next);
    applyTheme(next);
    setThemeState(next);
  }, []);

  const setColorPreset = useCallback((next: Exclude<ColorPresetId, "custom">) => {
    const nextPalette = paletteFromPreset(next);
    writeColorPresetCookie(next, nextPalette);
    applyColorPreset(next, nextPalette);
    setColorPresetState(next);
    setPaletteState(nextPalette);
  }, []);

  const setPaletteColor = useCallback((key: keyof ThemePalette, raw: string) => {
    setPaletteState((current) => {
      const value = normalizeThemeColor(raw, current[key]);
      const updated = { ...current, [key]: value };
      writeColorPresetCookie("custom", updated);
      applyColorPreset("custom", updated);
      setColorPresetState("custom");
      return updated;
    });
  }, []);

  const setFont = useCallback((next: ThemeFont) => {
    writeThemeFontCookie(next);
    applyThemeFont(next);
    setFontState(next);
  }, []);

  const setDesignStyle = useCallback((next: DesignStyle) => {
    writeDesignStyleCookie(next);
    applyDesignStyle(next);
    setDesignStyleState(next);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      colorPreset,
      palette,
      font,
      designStyle,
      setTheme,
      setColorPreset,
      setPaletteColor,
      setFont,
      setDesignStyle,
    }),
    [
      theme,
      colorPreset,
      palette,
      font,
      designStyle,
      setTheme,
      setColorPreset,
      setPaletteColor,
      setFont,
      setDesignStyle,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}

export function useThemeOptional() {
  return useContext(ThemeContext);
}
