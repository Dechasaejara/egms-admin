"use client";

import { Button, Tooltip } from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function LoginThemeToggle({ locale }: { locale: Locale }) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const next = isDark ? "light" : "dark";
  const label = t(locale, isDark ? "common.theme.light" : "common.theme.dark");
  const ariaLabel = `${t(locale, "common.theme.label")} — ${label}`;

  return (
    <Tooltip content={ariaLabel} side="bottom">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        iconOnly
        className="login-theme-toggle"
        aria-label={ariaLabel}
        aria-pressed={isDark}
        leadingIcon={
          <NavIcon
            name={isDark ? "sun" : "moon"}
            className="login-theme-toggle-icon"
          />
        }
        onClick={() => setTheme(next)}
      />
    </Tooltip>
  );
}
