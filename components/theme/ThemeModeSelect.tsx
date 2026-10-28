"use client";

import { THEME_MODE_LABEL_KEYS, THEMES } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function ThemeModeSelect({ locale }: { locale: Locale }) {
  const { theme, setTheme } = useTheme();

  return (
    <ul className="header-chrome-menu-list">
      {THEMES.map((option) => (
        <li key={option}>
          <button
            type="button"
            className={`header-chrome-menu-item theme-option ${
              option === theme ? "is-active" : ""
            }`.trim()}
            onClick={() => setTheme(option)}
          >
            <span className={`theme-swatch theme-swatch-${option}`} aria-hidden />
            {t(locale, THEME_MODE_LABEL_KEYS[option])}
          </button>
        </li>
      ))}
    </ul>
  );
}
