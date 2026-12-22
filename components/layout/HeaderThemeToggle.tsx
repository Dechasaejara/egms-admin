"use client";

import { Tooltip } from "@dechasaejara/react";
import { Button } from "@/components/ui/Button";
import { NavIcon } from "@/components/layout/NavIcon";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function HeaderThemeToggle({ locale }: { locale: Locale }) {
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
        className="egms-admin-header-control egms-header-theme-toggle" // pragma: allowlist secret
        aria-label={ariaLabel}
        aria-pressed={isDark}
        icon={
          <NavIcon
            name={isDark ? "sun" : "moon"}
            className="egms-admin-header-theme-icon" // pragma: allowlist secret
          />
        }
        iconPosition="start"
        onClick={() => setTheme(next)}
      >
        <span className="egms-header-theme-label">{label}</span>
      </Button>
    </Tooltip>
  );
}
