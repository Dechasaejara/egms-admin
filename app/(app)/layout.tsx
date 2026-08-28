import { headers } from "next/headers";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getWorkspace } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [workspace, locale] = await Promise.all([
    getWorkspace(),
    getLocale(),
  ]);
  const pathname = (await headers()).get("x-pathname") ?? "/";

  return (
    <AppShell
      user={workspace.session.user}
      pathname={pathname}
      locale={locale}
      organization={workspace.organization}
      organizations={workspace.organizations}
      allSelected={workspace.allSelected}
    >
      {children}
    </AppShell>
  );
}
