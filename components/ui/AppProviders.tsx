"use client";

import type { ReactNode } from "react";
import { ConnectionMonitor } from "@/components/layout/ConnectionMonitor";
import { ThemeProvider } from "@/components/theme/ThemeContext";
import { GlobalCursor } from "@/components/ui/GlobalCursor";
import { ToastProvider } from "@/components/ui/Toast";
import type { Locale } from "@/lib/i18n";
import type { ColorPresetId, Theme, ThemeFont, ThemePalette } from "@/lib/theme";

export function AppProviders({
  children,
  locale,
  theme,
  colorPreset,
  palette,
  font,
}: {
  children: ReactNode;
  locale: Locale;
  theme: Theme;
  colorPreset: ColorPresetId;
  palette: ThemePalette;
  font: ThemeFont;
}) {
  return (
    <ThemeProvider theme={theme} colorPreset={colorPreset} palette={palette} font={font}>
      <ToastProvider>
        <ConnectionMonitor locale={locale} />
        <GlobalCursor />
        {children}
      </ToastProvider>
    </ThemeProvider>
  );
}
