"use client";

import { THEME_PALETTE_FIELDS } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function ThemePaletteFields({ locale }: { locale: Locale }) {
  const { palette, setPaletteColor } = useTheme();

  return (
    <div className="theme-explore-block">
      <p className="theme-preset-heading">{t(locale, "common.theme.explore")}</p>
      <div className="theme-color-fields">
        {THEME_PALETTE_FIELDS.map((field) => (
          <label key={field.key} className="theme-color-field">
            <span className="theme-color-label">{t(locale, field.labelKey)}</span>
            <input
              className="theme-color-input"
              type="color"
              value={palette[field.key]}
              aria-label={t(locale, field.labelKey)}
              onChange={(event) => setPaletteColor(field.key, event.target.value)}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
