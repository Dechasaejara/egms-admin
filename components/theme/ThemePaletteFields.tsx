"use client";

import { Input } from "@dechasaejara/react";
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
          <Input
            key={field.key}
            type="color"
            size="sm"
            label={t(locale, field.labelKey)}
            classNames={{
              root: "theme-color-field",
              label: "theme-color-label",
              input: "theme-color-input agency-input",
            }}
            value={palette[field.key]}
            onChange={(event) => setPaletteColor(field.key, event.target.value)}
          />
        ))}
      </div>
    </div>
  );
}