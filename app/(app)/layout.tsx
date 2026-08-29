import { headers } from "next/headers";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { requireSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ user }, locale] = await Promise.all([requireSession(), getLocale()]);
  const pathname = (await headers()).get("x-pathname") ?? "/";

  return (
    <AppShell user={user} pathname={pathname} locale={locale}>
      {children}
    </AppShell>
  );
}
