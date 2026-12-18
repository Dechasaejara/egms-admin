"use client";

import { Select } from "@dechasaejara/react";
import { FONTS, THEME_FONT_LABEL_KEYS } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";
import type { ThemeFont } from "@/lib/theme";

export function ThemeFontSelect({ locale }: { locale: Locale }) {
  const { font, setFont } = useTheme();

  return (
    <Select
      size="sm"
      label={t(locale, "common.theme.font")}
      className="theme-font-field"
      classNames={{ root: "theme-font-field" }}
      value={font}
      options={FONTS.map((option) => ({
        value: option,
        label: t(locale, THEME_FONT_LABEL_KEYS[option]),
      }))}
      onValueChange={(next) => {
        if (FONTS.includes(next as ThemeFont)) {
          setFont(next as ThemeFont);
        }
      }}
    />
  );
}