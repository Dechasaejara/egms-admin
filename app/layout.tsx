import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono, Noto_Sans_Ethiopic } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/ui/AppProviders";
import { getLocale } from "@/lib/i18n/server";
import "./globals.css";

export const dynamic = "force-dynamic";

const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const ethiopic = Noto_Sans_Ethiopic({
  variable: "--font-ethiopic",
  subsets: ["ethiopic"],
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
  return (
    <html
      lang={locale}
      className={`${sans.variable} ${ethiopic.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AppProviders locale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
