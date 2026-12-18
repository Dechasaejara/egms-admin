"use client";

import { Button } from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import { THEME_MODE_LABEL_KEYS, THEMES } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function ThemeModeSelect({ locale }: { locale: Locale }) {
  const { theme, setTheme } = useTheme();

  return (
    <ul className="theme-mode-list header-chrome-menu-list">
      {THEMES.map((option) => (
        <li key={option}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            fullWidth
            className={cx("theme-option header-chrome-menu-item", option === theme && "is-active")}
            onClick={() => setTheme(option)}
          >
            <span className={`theme-swatch theme-swatch-${option}`} aria-hidden />
            {t(locale, THEME_MODE_LABEL_KEYS[option])}
          </Button>
        </li>
      ))}
    </ul>
  );
}