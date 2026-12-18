"use client";

import { Button } from "@dechasaejara/react";
import { cx } from "@dechasaejara/utils";
import { DESIGN_STYLE_LABEL_KEYS, DESIGN_STYLES } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function ThemeDesignStyleSelect({ locale }: { locale: Locale }) {
  const { designStyle, setDesignStyle } = useTheme();

  return (
    <ul className="theme-shell-style-list">
      {DESIGN_STYLES.map((style) => {
        const active = style === designStyle;
        return (
          <li key={style}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              fullWidth
              className={cx("theme-shell-style-option", active && "is-active")}
              aria-pressed={active}
              onClick={() => setDesignStyle(style)}
            >
              <span
                className={`theme-shell-style-preview theme-shell-style-preview--${style}`}
                aria-hidden
              />
              <span className="theme-shell-style-copy">
                <span className="theme-shell-style-name">
                  {t(locale, DESIGN_STYLE_LABEL_KEYS[style])}
                </span>
              </span>
            </Button>
          </li>
        );
      })}
    </ul>
  );
}