"use client";

import { FONTS, THEME_FONT_LABEL_KEYS } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";
import type { ThemeFont } from "@/lib/theme";

export function ThemeFontSelect({ locale }: { locale: Locale }) {
  const { font, setFont } = useTheme();

  return (
    <label className="theme-font-field">
      <span className="theme-color-label">{t(locale, "common.theme.font")}</span>
      <select
        className="field theme-font-select"
        value={font}
        aria-label={t(locale, "common.theme.font")}
        onChange={(event) => {
          const next = event.target.value;
          if (FONTS.includes(next as ThemeFont)) {
            setFont(next as ThemeFont);
          }
        }}
      >
        {FONTS.map((option) => (
          <option key={option} value={option}>
            {t(locale, THEME_FONT_LABEL_KEYS[option])}
          </option>
        ))}
      </select>
    </label>
  );
}
