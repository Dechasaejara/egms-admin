"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { AuthUser, PlatformStatus, ReferenceItem } from "@/lib/api/types";
import { canReadNotifications, canReadSearch, isPlatformAdmin } from "@/lib/auth/permissions";
import { RoutePage } from "@/components/layout/RoutePage";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { HeaderChromeCluster } from "@/components/layout/HeaderChrome";
import { HeaderProfileMenu } from "@/components/layout/HeaderProfileMenu";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { ThemeSwitcher } from "@/components/layout/ThemeSwitcher";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { PlatformBanner, PlatformModeProvider } from "@/components/platform/PlatformMode";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { OidcSessionRenew } from "@/components/auth/OidcSessionRenew";
import { AppFooter } from "@/components/layout/AppFooter";
import { OrganizationScopeTransitionProvider } from "@/components/ui/OrganizationScopeTransition";
import { AppLogo } from "@/components/ui/AppLogo";
import { t, type Locale } from "@/lib/i18n";
import { useMediaQuery } from "@/lib/use-media-query";

export function AppShell({
  user,
  pathname,
  locale,
  languages,
  platform,
  platformBanner,
  localeSwitcher,
  platformModeSync,
  children,
}: {
  user: AuthUser;
  pathname: string;
  locale: Locale;
  languages: ReferenceItem[];
  platform: PlatformStatus | null;
  /** Server `Suspense` slot — platform banner streams after session. */
  platformBanner?: ReactNode;
  /** Server `Suspense` slot — language options from reference API. */
  localeSwitcher?: ReactNode;
  /** Server `Suspense` slot — write-freeze synced with platform status. */
  platformModeSync?: ReactNode;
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
    const frame = window.requestAnimationFrame(() => {
      const stored = window.localStorage.getItem("egms_sidebar_collapsed");
      if (stored === "1" || stored === "0") {
        setCollapsed(stored === "1");
        return;
      }
      setCollapsed(window.matchMedia("(max-width: 1100px)").matches);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem("egms_sidebar_collapsed", next ? "1" : "0");
      return next;
    });
  }

  return (
    <OrganizationScopeTransitionProvider>
    <div className="app-shell">
      <OidcSessionRenew />
      <header className="app-topbar">
        <div className="app-chrome-bar">
          <div className="app-header-start">
            <MobileNav pathname={pathname} locale={locale} user={user} />
            <div className="app-header-brand">
              <Link
                href="/"
                className="brand-mark app-header-logo app-header-logo-link"
                aria-label={t(locale, "nav.overview")}
              >
                <AppLogo alt={product} size="sm" />
              </Link>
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
              <ThemeSwitcher locale={locale} />
              {localeSwitcher ?? (
                <LocaleSwitcher locale={locale} languages={languages} />
              )}
              <HeaderProfileMenu locale={locale} user={user} />
            </HeaderChromeCluster>
          </div>
        </div>
        {platformBanner ?? (
          <PlatformBanner locale={locale} status={platform} />
        )}
      </header>
      <div className="app-body">
        <Sidebar
          pathname={pathname}
          locale={locale}
          user={user}
          collapsed={isDesktop && collapsed}
          toggleLabel={toggleLabel}
          onToggleCollapse={toggleCollapsed}
          onRequestExpand={() => {
            window.localStorage.setItem("egms_sidebar_collapsed", "0");
            setCollapsed(false);
          }}
        />
        <div className="app-frame">
          <main className="app-main">
            <PlatformModeProvider
              restrictsWrites={Boolean(platform?.restrictsWrites)}
              adminBypass={isPlatformAdmin(user)}
              modeSync={platformModeSync}
            >
              <div className="app-workspace">
                <div className="page-shell">
                  <div className="page-stack">
                    <RoutePage>{children}</RoutePage>
                  </div>
                </div>
              </div>
            </PlatformModeProvider>
          </main>
          <AppFooter locale={locale} />
        </div>
      </div>
    </div>
    </OrganizationScopeTransitionProvider>
  );
}
