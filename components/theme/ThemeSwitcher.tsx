"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { NavIcon } from "@/components/layout/NavIcon";
import { THEME_MODE_LABEL_KEYS } from "@/components/theme/constants";
import { useTheme } from "@/components/theme/ThemeContext";
import { ThemeColorPresetSelect } from "@/components/theme/ThemeColorPresetSelect";
import { ThemeFontSelect } from "@/components/theme/ThemeFontSelect";
import { ThemeModeSelect } from "@/components/theme/ThemeModeSelect";
import { ThemePaletteFields } from "@/components/theme/ThemePaletteFields";
import { t, type Locale } from "@/lib/i18n";

export function ThemeSwitcher({ locale }: { locale: Locale }) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <HeaderChromeMenu>
      <div ref={rootRef}>
        <HeaderChromeButton
          label={t(locale, "common.theme.label")}
          expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <NavIcon name="theme" className="header-chrome-icon" />
          <span className="sr-only">{t(locale, THEME_MODE_LABEL_KEYS[theme])}</span>
        </HeaderChromeButton>

        {open ? (
          <HeaderChromePanel id={panelId} title={t(locale, "common.theme.label")}>
            <p className="theme-section-heading">{t(locale, "common.theme.appearance")}</p>
            <ThemeModeSelect locale={locale} />
            <ThemeColorPresetSelect locale={locale} />
            <ThemePaletteFields locale={locale} />
            <div className="theme-color-fields">
              <ThemeFontSelect locale={locale} />
            </div>
          </HeaderChromePanel>
        ) : null}
      </div>
    </HeaderChromeMenu>
  );
}
