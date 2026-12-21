"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { AppLayout } from "@dechasaejara/react";
import type { AuthUser, PlatformStatus, ReferenceItem } from "@/lib/api/types";
import {
  canReadNotifications,
  canReadSearch,
  isPlatformAdmin,
} from "@/lib/auth/permissions";
import { AdminAppHeader } from "@/components/layout/AdminAppHeader";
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
import { t, type Locale } from "@/lib/i18n";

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
  const product = t(locale, "app.product");
  const appName = t(locale, "app.name");
  const showSearch = canReadSearch(user);
  const showNotifications = canReadNotifications(user);
  const navItems = useMemo(
    () => agencyNavItemsForUser(user, locale),
    [user, locale],
  );

  return (
    <OrganizationScopeTransitionProvider>
      <OidcSessionRenew />
      <AppLayout
        className="egms-app-layout"
        brand={{
          product,
          title: appName,
          href: "/",
          mark: <AppLogo alt={product} size="sm" />,
        }}
        pathname={pathname}
        items={navItems}
        linkAs={Link}
        navAriaLabel={appName}
        collapseStorageKey="egms_sidebar_collapsed"
        sidebarToggleLabel={t(locale, "app.collapseSidebar")}
        renderTopbar={({ onToggleSidebar, sidebarExpanded }) => (
          <AdminAppHeader
            locale={locale}
            sidebarExpanded={sidebarExpanded}
            onToggleSidebar={onToggleSidebar}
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
        )}
        footer={
          <div className="sidebar-foot egms-sidebar-foot">
            <div className="sidebar-foot-art" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/MOR.jpg" alt="" className="sidebar-foot-photo" />
            </div>
            <p className="sidebar-foot-motto">{t(locale, "app.sidebarMotto")}</p>
          </div>
        }
        frameExtra={
          platformBanner ?? <PlatformBanner locale={locale} status={platform} />
        }
      >
        <PlatformModeProvider
          restrictsWrites={Boolean(platform?.restrictsWrites)}
          adminBypass={isPlatformAdmin(user)}
          modeSync={platformModeSync}
        >
          <div className="egms-app-main-column">
            <AppMainLayout>
              <RoutePage>{children}</RoutePage>
            </AppMainLayout>
            <AppFooter locale={locale} />
          </div>
        </PlatformModeProvider>
      </AppLayout>
    </OrganizationScopeTransitionProvider>
  );
}
