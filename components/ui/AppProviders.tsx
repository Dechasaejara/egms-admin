"use client";

import type { ReactNode } from "react";
import {
  AgencyIntlProvider,
  AgencyProvider,
  amMessages,
  enMessages,
} from "@dechasaejara/react";
import { EgmsTheme } from "@dechasaejara/brand-egms";
import { ConnectionMonitor } from "@/components/layout/ConnectionMonitor";
import { ThemeProvider, useTheme } from "@/components/theme/ThemeContext";
import { GlobalCursor } from "@/components/ui/GlobalCursor";
import { ToastProvider } from "@/components/ui/Toast";
import type { Locale } from "@/lib/i18n";
import type { DesignStyle } from "@/lib/design-style";
import type { ColorPresetId, Theme, ThemeFont, ThemePalette } from "@/lib/theme";

function MehbubThemeBridge({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  const { theme, designStyle } = useTheme();
  return (
    <AgencyProvider
      theme={EgmsTheme}
      mode={theme === "dark" ? "dark" : "light"}
      designStyle={designStyle}
      className="flex min-h-full flex-1 flex-col"
    >
      <AgencyIntlProvider
        locale={locale}
        messages={{ en: enMessages, am: amMessages }}
      >
        {children}
      </AgencyIntlProvider>
    </AgencyProvider>
  );
}

export function AppProviders({
  children,
  locale,
  theme,
  colorPreset,
  palette,
  font,
  designStyle,
}: {
  children: ReactNode;
  locale: Locale;
  theme: Theme;
  colorPreset: ColorPresetId;
  palette: ThemePalette;
  font: ThemeFont;
  designStyle: DesignStyle;
}) {
  return (
    <ThemeProvider
      theme={theme}
      colorPreset={colorPreset}
      palette={palette}
      font={font}
      designStyle={designStyle}
    >
      <MehbubThemeBridge locale={locale}>
        <ToastProvider>
          <ConnectionMonitor locale={locale} />
          <GlobalCursor />
          {children}
        </ToastProvider>
      </MehbubThemeBridge>
    </ThemeProvider>
  );
}
