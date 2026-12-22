"use client";

/* pragma: allowlist secret */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppShell as AgencyAppShell } from "@dechasaejara/react";
import type { AuthUser, PlatformStatus, ReferenceItem } from "@/lib/api/types";
import {
  canReadNotifications,
  canReadSearch,
  isPlatformAdmin, // pragma: allowlist secret
} from "@/lib/auth/permissions";
import { AdminAppHeader } from "@/components/layout/AdminAppHeader"; // pragma: allowlist secret
import { AppMainLayout } from "@/components/layout/AppMainLayout";
import { RoutePage } from "@/components/layout/RoutePage";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { HeaderDesignStyleSelect } from "@/components/layout/HeaderDesignStyleSelect";
import { HeaderProfileMenu } from "@/components/layout/HeaderProfileMenu";
import { HeaderThemeToggle } from "@/components/layout/HeaderThemeToggle";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { PlatformBanner, PlatformModeProvider } from "@/components/platform/PlatformMode";
import { OidcSessionRenew } from "@/components/auth/OidcSessionRenew";
import { AppFooter } from "@/components/layout/AppFooter";
import { OrganizationScopeTransitionProvider } from "@/components/ui/OrganizationScopeTransition";
import { AppLogo } from "@/components/ui/AppLogo";
import { agencyNavItemsForUser } from "@/lib/nav-agency";
import { resolveNavPath } from "@/lib/nav";
import { t, type Locale } from "@/lib/i18n";

const COLLAPSE_STORAGE_KEY = "egms_sidebar_collapsed";

export function AppShell({
  user,
  pathname: serverPathname,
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
  platformBanner?: ReactNode;
  localeSwitcher?: ReactNode;
  platformModeSync?: ReactNode;
  children: ReactNode;
}) {
  const clientPathname = usePathname();
  const pathname = resolveNavPath(clientPathname ?? serverPathname);
  const product = t(locale, "app.product");
  const appName = t(locale, "app.name");
  const showSearch = canReadSearch(user);
  const showNotifications = canReadNotifications(user);
  const navItems = useMemo(
    () => agencyNavItemsForUser(user, locale),
    [user, locale],
  );

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    const stored = window.localStorage.getItem(COLLAPSE_STORAGE_KEY);
    if (stored === "1" || stored === "0") {
      setCollapsed(stored === "1");
      return;
    }
    setCollapsed(window.matchMedia("(max-width: 1100px)").matches);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function persistCollapsed(next: boolean) {
    setCollapsed(next);
    window.localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? "1" : "0");
  }

  function toggleSidebar() {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 960px)").matches
    ) {
      setMobileOpen((open) => !open);
      return;
    }
    persistCollapsed(!collapsed);
  }

  return (
    <OrganizationScopeTransitionProvider>
      <OidcSessionRenew />
      <AgencyAppShell
        className="egms-app-layout agency-app-layout"
        mainClassName="agency-app-layout-main"
        collapsed={hydrated ? collapsed : false}
        onCollapsedChange={persistCollapsed}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
        sidebar={{
          brand: {
            product,
            title: appName,
            href: "/",
            mark: <AppLogo alt={product} size="sm" />,
          },
          pathname,
          items: navItems,
          linkAs: Link,
          navAriaLabel: appName,
          footer: (
            <div className="sidebar-foot egms-sidebar-foot">
              <div className="sidebar-foot-art" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/MOR.jpg" alt="" className="sidebar-foot-photo" />
              </div>
              <p className="sidebar-foot-motto">{t(locale, "app.sidebarMotto")}</p>
            </div>
          ),
        }}
        topbar={
          <AdminAppHeader // pragma: allowlist secret
            locale={locale}
            sidebarExpanded={!collapsed}
            onToggleSidebar={toggleSidebar}
            search={showSearch ? <GlobalSearch locale={locale} /> : undefined}
            notifications={
              showNotifications ? <NotificationBell locale={locale} /> : undefined
            }
            localeSwitcher={
              localeSwitcher ?? (
                <LocaleSwitcher locale={locale} languages={languages} />
              )
            }
            designStyle={<HeaderDesignStyleSelect locale={locale} />}
            theme={<HeaderThemeToggle locale={locale} />}
            account={<HeaderProfileMenu locale={locale} user={user} />}
          />
        }
        frameExtra={
          platformBanner ?? <PlatformBanner locale={locale} status={platform} />
        }
      >
        <PlatformModeProvider
          restrictsWrites={Boolean(platform?.restrictsWrites)}
          adminBypass={isPlatformAdmin(user)} // pragma: allowlist secret
          modeSync={platformModeSync}
        >
          <div className="egms-app-main-column">
            <AppMainLayout>
              <RoutePage>{children}</RoutePage>
            </AppMainLayout>
            <AppFooter locale={locale} />
          </div>
        </PlatformModeProvider>
      </AgencyAppShell>
    </OrganizationScopeTransitionProvider>
  );
}
