"use client";

import { SidebarAccount } from "@/components/layout/SidebarAccount";
import { NavMenu } from "@/components/layout/NavMenu";
import { AppLogo } from "@/components/ui/AppLogo";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function Sidebar({
  pathname,
  locale,
  user,
  collapsed,
  onRequestExpand,
}: {
  pathname: string;
  locale: Locale;
  user: AuthUser;
  collapsed: boolean;
  onRequestExpand: () => void;
}) {
  const product = t(locale, "app.product");

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      
      <div className="sidebar-brand shell-chrome">
        <span className="brand-mark shrink-0">
          <AppLogo alt={product} size="md" />
        </span>
        {collapsed ? (
          <span className="sr-only">{product}</span>
        ) : (
          <div className="sidebar-brand-copy">
            <p className="sidebar-brand-product">{product}</p>
            <p className="sidebar-brand-title">{t(locale, "app.name")}</p>
          </div>
        )}
      </div>

      <div className="sidebar-nav">
        <NavMenu
          pathname={pathname}
          locale={locale}
          user={user}
          collapsed={collapsed}
          onRequestExpand={onRequestExpand}
        />
      </div>

      <SidebarAccount locale={locale} user={user} collapsed={collapsed} />
    </aside>
  );
}
