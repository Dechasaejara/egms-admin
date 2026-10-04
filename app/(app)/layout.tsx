import { headers } from "next/headers";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getLanguages } from "@/lib/api/reference";
import { requireSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { getTheme, getThemeFont, getThemePalette } from "@/lib/theme-server";
import { query } from "@/lib/query";

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ user }, locale, theme, palette, font, languages] = await Promise.all([
    requireSession(),
    getLocale(),
    getTheme(),
    getThemePalette(),
    getThemeFont(),
    query((token) => getLanguages(token)),
  ]);
  const pathname = (await headers()).get("x-pathname") ?? "/";

  return (
    <AppShell
      user={user}
      pathname={pathname}
      locale={locale}
      theme={theme}
      palette={palette}
      font={font}
      languages={languages.ok ? languages.data : []}
    >
      {children}
    </AppShell>
  );
}
