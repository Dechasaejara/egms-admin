import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter, Source_Sans_3 } from "next/font/google";
import type { ReactNode } from "react";
import { WebVitals } from "@/components/WebVitals";
import { AppProviders } from "@/components/ui/AppProviders";
import { getLocale } from "@/lib/i18n/server";
import { themeColorVars } from "@/lib/theme";
import {
  getColorPreset,
  getDesignStyle,
  getTheme,
  getThemeFont,
  getThemePalette,
} from "@/lib/theme-server";
import "./globals.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sourceSans = Source_Sans_3({
  variable: "--font-source",
  subsets: ["latin"],
});

/**
 * Noto Sans Ethiopic via CSS link — Turbopack's next/font/google resolver fails on this
 * face ("queries have exactly one entry" / missing @vercel/turbopack-next font module).
 */
const ETHIOPIC_FONT_FAMILY = '"Noto Sans Ethiopic", "Noto Sans", sans-serif';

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
  const designStyle = await getDesignStyle();
  return (
    <html
      lang={locale}
      data-theme={theme}
      data-color-preset={colorPreset}
      data-font={font}
      data-design-style={designStyle}
      style={
        {
          ...themeColorVars(palette),
          ["--font-ethiopic"]: ETHIOPIC_FONT_FAMILY,
        } as CSSProperties
      }
      className={`${sans.variable} ${sourceSans.variable} ${mono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* MoR Stitch faces by family name; Noto Sans Ethiopic fails under Turbopack next/font. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&family=Noto+Sans+Ethiopic:wght@400;500;600&family=Sora:wght@600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-full flex-col">
        <WebVitals />
        <AppProviders
          locale={locale}
          theme={theme}
          colorPreset={colorPreset}
          palette={palette}
          font={font}
          designStyle={designStyle}
        >
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
