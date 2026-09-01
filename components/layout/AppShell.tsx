"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { AuthUser, ReferenceItem } from "@/lib/api/types";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { NavIcon } from "@/components/layout/NavIcon";
import { Sidebar } from "@/components/layout/Sidebar";
import { Button } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";
import { useMediaQuery } from "@/lib/use-media-query";

export function AppShell({
  user,
  pathname,
  locale,
  languages,
  children,
}: {
  user: AuthUser;
  pathname: string;
  locale: Locale;
  languages: ReferenceItem[];
  children: ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [collapsed, setCollapsed] = useState(false);
  const toggleLabel = t(
    locale,
    collapsed ? "app.expandSidebar" : "app.collapseSidebar",
  );

  useEffect(() => {
    if (!isDesktop) setCollapsed(false);
  }, [isDesktop]);

  return (
    <div className="flex h-dvh min-h-0 bg-canvas">
      <Sidebar
        pathname={pathname}
        locale={locale}
        user={user}
        collapsed={isDesktop && collapsed}
        onRequestExpand={() => setCollapsed(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 bg-surface">
          <div className="app-header-bar shell-chrome">
            <MobileNav pathname={pathname} locale={locale} user={user} />
            {isDesktop ? (
              <Button
                type="button"
                variant="ghost"
                className="header-sidebar-toggle sidebar-collapse-btn shrink-0"
                aria-label={toggleLabel}
                aria-expanded={!collapsed}
                onClick={() => setCollapsed((current) => !current)}
              >
                <NavIcon name={collapsed ? "expand" : "collapse"} />
              </Button>
            ) : null}
            <div className="min-w-0 flex-1" />
            <div className="flex min-w-0 shrink-0 items-center gap-2">
              <LocaleSwitcher locale={locale} languages={languages} />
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
