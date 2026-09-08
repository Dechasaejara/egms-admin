"use client";

import { SidebarAccount } from "@/components/layout/SidebarAccount";
import { NavMenu } from "@/components/layout/NavMenu";
import type { AuthUser } from "@/lib/api/types";
import { type Locale } from "@/lib/i18n";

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
  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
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
