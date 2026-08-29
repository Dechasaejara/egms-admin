import type { ReactNode } from "react";
import type { AuthUser } from "@/lib/api/types";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import type { Locale } from "@/lib/i18n";

export function AppShell({
  user,
  pathname,
  locale,
  children,
}: {
  user: AuthUser;
  pathname: string;
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh min-h-0 bg-canvas">
      <Sidebar pathname={pathname} locale={locale} user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-hairline bg-surface">
          <div className="gov-stripe" />
          <div className="app-header-bar">
            <MobileNav pathname={pathname} locale={locale} user={user} />
            <div className="min-w-0 flex-1" />
            <div className="flex min-w-0 shrink-0 items-center gap-2">
              <LocaleSwitcher locale={locale} />
            </div>
          </div>
        </header>
        <main className="app-main">
          <div className="page-shell">
            <div className="page-stack">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
