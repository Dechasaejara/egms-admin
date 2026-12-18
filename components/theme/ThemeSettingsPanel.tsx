"use client";

import { ThemeColorPresetSelect } from "@/components/theme/ThemeColorPresetSelect";
import { ThemeDesignStyleSelect } from "@/components/theme/ThemeDesignStyleSelect";
import { ThemeFontSelect } from "@/components/theme/ThemeFontSelect";
import { ThemeModeSelect } from "@/components/theme/ThemeModeSelect";
import { ThemePaletteFields } from "@/components/theme/ThemePaletteFields";
import { t, type Locale } from "@/lib/i18n";

/** Shared appearance controls (account page; formerly header theme menu). */
export function ThemeSettingsPanel({ locale }: { locale: Locale }) {
  return (
    <div className="theme-settings-panel">
      <p className="theme-section-heading">{t(locale, "common.theme.shellStyle")}</p>
      <ThemeDesignStyleSelect locale={locale} />
      <p className="theme-section-heading theme-section-heading--split">
        {t(locale, "common.theme.appearance")}
      </p>
      <ThemeModeSelect locale={locale} />
      <ThemeColorPresetSelect locale={locale} />
      <div className="theme-preset-block">
        <ThemeFontSelect locale={locale} />
      </div>
      <ThemePaletteFields locale={locale} />
    </div>
  );
}