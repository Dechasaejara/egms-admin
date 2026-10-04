"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { AuthUser, ReferenceItem } from "@/lib/api/types";
import { canReadNotifications, canReadSearch } from "@/lib/auth/permissions";
import { AppFooter } from "@/components/layout/AppFooter";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { HeaderChromeCluster } from "@/components/layout/HeaderChrome";
import { HeaderProfileMenu } from "@/components/layout/HeaderProfileMenu";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { ThemeSwitcher } from "@/components/layout/ThemeSwitcher";
import type { Theme, ThemeFont, ThemePalette } from "@/lib/theme";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { AppLogo } from "@/components/ui/AppLogo";
import { t, type Locale } from "@/lib/i18n";
import { useMediaQuery } from "@/lib/use-media-query";

export function AppShell({
  user,
  pathname,
  locale,
  theme,
  palette,
  font,
  languages,
  children,
}: {
  user: AuthUser;
  pathname: string;
  locale: Locale;
  theme: Theme;
  palette: ThemePalette;
  font: ThemeFont;
  languages: ReferenceItem[];
  children: ReactNode;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [collapsed, setCollapsed] = useState(false);
  const toggleLabel = t(
    locale,
    collapsed ? "app.expandSidebar" : "app.collapseSidebar",
  );
  const product = t(locale, "app.product");
  const showSearch = canReadSearch(user);
  const showNotifications = canReadNotifications(user);

  useEffect(() => {
    if (!isDesktop) setCollapsed(false);
  }, [isDesktop]);

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-chrome-bar">
          <div className="app-header-start">
            <MobileNav pathname={pathname} locale={locale} user={user} />
            <div className="app-header-brand">
              <span className="brand-mark app-header-logo">
                <AppLogo alt={product} size="sm" />
              </span>
              <div className="app-header-brand-copy">
                <p className="app-header-product">{product}</p>
                <p className="app-header-title">{t(locale, "app.name")}</p>
              </div>
            </div>
          </div>

          <div className="app-header-search">
            {showSearch ? <GlobalSearch locale={locale} /> : null}
          </div>

          <div className="app-header-actions">
            <HeaderChromeCluster>
              {showNotifications ? <NotificationBell locale={locale} /> : null}
              <ThemeSwitcher locale={locale} theme={theme} palette={palette} font={font} />
              <LocaleSwitcher locale={locale} languages={languages} />
              <HeaderProfileMenu locale={locale} user={user} />
            </HeaderChromeCluster>
          </div>
        </div>
      </header>

      <div className="app-body">
        <Sidebar
          pathname={pathname}
          locale={locale}
          user={user}
          collapsed={isDesktop && collapsed}
          toggleLabel={toggleLabel}
          onToggleCollapse={() => setCollapsed((current) => !current)}
          onRequestExpand={() => setCollapsed(false)}
        />
        <main className="app-main">
          <div className="app-workspace">
            <div className="page-shell">
              <div className="page-stack">{children}</div>
            </div>
          </div>
        </main>
      </div>

      <AppFooter locale={locale} />
    </div>
  );
}
