"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { NavIcon } from "@/components/layout/NavIcon";
import {
  applyTheme,
  applyThemeFont,
  applyThemePalette,
  writeThemeCookie,
  writeThemeFontCookie,
  writeThemePaletteCookie,
} from "@/lib/theme-client";
import {
  FONTS,
  normalizeThemeColor,
  THEMES,
  type Theme,
  type ThemeFont,
  type ThemePalette,
} from "@/lib/theme";
import { t, type Locale } from "@/lib/i18n";

const MODE_LABELS = {
  light: "common.theme.light",
  dark: "common.theme.dark",
  colored: "common.theme.colored",
} as const;

const FONT_LABELS = {
  inter: "common.theme.fonts.inter",
  source: "common.theme.fonts.source",
  nunito: "common.theme.fonts.nunito",
  manrope: "common.theme.fonts.manrope",
  dm: "common.theme.fonts.dm",
} as const;

const COLOR_FIELDS = [
  { key: "primary", label: "common.theme.primary" },
  { key: "secondary", label: "common.theme.secondary" },
  { key: "accent", label: "common.theme.accent" },
] as const;

export function ThemeSwitcher({
  locale,
  theme,
  palette,
  font,
}: {
  locale: Locale;
  theme: Theme;
  palette: ThemePalette;
  font: ThemeFont;
}) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(theme);
  const [colors, setColors] = useState(palette);
  const [currentFont, setCurrentFont] = useState(font);

  useEffect(() => {
    setCurrent(theme);
  }, [theme]);

  useEffect(() => {
    setColors(palette);
  }, [palette]);

  useEffect(() => {
    setCurrentFont(font);
  }, [font]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function onThemeChange(next: Theme) {
    writeThemeCookie(next);
    applyTheme(next);
    setCurrent(next);
  }

  function onColorChange(key: keyof ThemePalette, next: string) {
    const value = normalizeThemeColor(next, colors[key]);
    const updated = { ...colors, [key]: value };
    setColors(updated);
    writeThemePaletteCookie(updated);
    applyThemePalette(updated);
  }

  function onFontChange(next: string) {
    if (!FONTS.includes(next as ThemeFont)) return;
    const value = next as ThemeFont;
    setCurrentFont(value);
    writeThemeFontCookie(value);
    applyThemeFont(value);
  }

  return (
    <HeaderChromeMenu>
      <div ref={rootRef}>
        <HeaderChromeButton
          label={t(locale, "common.theme.label")}
          expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <NavIcon name="theme" className="header-chrome-icon" />
          <span className="sr-only">{t(locale, MODE_LABELS[current])}</span>
        </HeaderChromeButton>

        {open ? (
          <HeaderChromePanel id={panelId} title={t(locale, "common.theme.label")}>
            <ul className="header-chrome-menu-list">
              {THEMES.map((option) => (
                <li key={option}>
                  <button
                    type="button"
                    className={`header-chrome-menu-item theme-option ${
                      option === current ? "is-active" : ""
                    }`.trim()}
                    onClick={() => onThemeChange(option)}
                  >
                    <span className={`theme-swatch theme-swatch-${option}`} aria-hidden />
                    {t(locale, MODE_LABELS[option])}
                  </button>
                </li>
              ))}
            </ul>
            <div className="theme-color-fields">
              {COLOR_FIELDS.map((field) => (
                <label key={field.key} className="theme-color-field">
                  <span className="theme-color-label">{t(locale, field.label)}</span>
                  <input
                    className="theme-color-input"
                    type="color"
                    value={colors[field.key]}
                    aria-label={t(locale, field.label)}
                    onChange={(event) => onColorChange(field.key, event.target.value)}
                  />
                </label>
              ))}
              <label className="theme-font-field">
                <span className="theme-color-label">{t(locale, "common.theme.font")}</span>
                <select
                  className="field theme-font-select"
                  value={currentFont}
                  aria-label={t(locale, "common.theme.font")}
                  onChange={(event) => onFontChange(event.target.value)}
                >
                  {FONTS.map((option) => (
                    <option key={option} value={option}>
                      {t(locale, FONT_LABELS[option])}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </HeaderChromePanel>
        ) : null}
      </div>
    </HeaderChromeMenu>
  );
}
