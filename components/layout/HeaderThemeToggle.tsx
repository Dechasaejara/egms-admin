"use client";

import { Switch, Tooltip } from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import { useTheme } from "@/components/theme/ThemeContext";
import { t, type Locale } from "@/lib/i18n";

export function HeaderThemeToggle({ locale }: { locale: Locale }) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const modeLabel = t(locale, isDark ? "common.theme.dark" : "common.theme.light");
  const ariaLabel = `${t(locale, "common.theme.label")} — ${modeLabel}`;

  return (
    <Tooltip content={ariaLabel} side="bottom">
      <div className="egms-admin-header-theme-control">
        <NavIcon
          name="theme"
          className="egms-admin-header-theme-icon"
          aria-hidden
        />
        <Switch
          size="sm"
          checked={isDark}
          aria-label={ariaLabel}
          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
        />
      </div>
    </Tooltip>
  );
}
