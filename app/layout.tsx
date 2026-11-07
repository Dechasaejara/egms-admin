import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter, Noto_Sans_Ethiopic, Source_Sans_3 } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/ui/AppProviders";
import { getLocale } from "@/lib/i18n/server";
import { themeColorVars } from "@/lib/theme";
import { getColorPreset, getTheme, getThemeFont, getThemePalette } from "@/lib/theme-server";
import "./globals.css";

const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sourceSans = Source_Sans_3({
  variable: "--font-source",
  subsets: ["latin"],
});

const ethiopic = Noto_Sans_Ethiopic({
  variable: "--font-ethiopic",
  subsets: ["ethiopic"],
  weight: ["400", "500", "600"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "EGMS Admin",
  description: "Ethiopian Goods Marking System administration console",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getLocale();
  const theme = await getTheme();
  const colorPreset = await getColorPreset();
  const palette = await getThemePalette();
  const font = await getThemeFont();
  return (
    <html
      lang={locale}
      data-theme={theme}
      data-color-preset={colorPreset}
      data-font={font}
      style={themeColorVars(palette) as CSSProperties}
      className={`${sans.variable} ${sourceSans.variable} ${ethiopic.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AppProviders
          locale={locale}
          theme={theme}
          colorPreset={colorPreset}
          palette={palette}
          font={font}
        >
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
