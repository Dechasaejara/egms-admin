"use client";

import { NavMenu } from "@/components/layout/NavMenu";
import { ShellToggleButton } from "@/components/layout/ShellToggleButton";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function Sidebar({
  pathname,
  locale,
  user,
  collapsed,
  toggleLabel,
  onToggleCollapse,
  onRequestExpand,
}: {
  pathname: string;
  locale: Locale;
  user: AuthUser;
  collapsed: boolean;
  toggleLabel: string;
  onToggleCollapse: () => void;
  onRequestExpand: () => void;
}) {
  const product = t(locale, "app.product");

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      <div className="sidebar-brand">
        <div className="sidebar-brand-copy">
          <p className="sidebar-brand-product">{product}</p>
          <p className="sidebar-brand-title">{t(locale, "app.name")}</p>
        </div>
        <ShellToggleButton
          kind={collapsed ? "expand" : "collapse"}
          label={toggleLabel}
          expanded={!collapsed}
          onClick={onToggleCollapse}
          className="sidebar-rail-toggle"
        />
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
      <div className="sidebar-foot">
        <div className="sidebar-foot-art" aria-hidden>
          <img src="/MOR.jpg" alt="" className="sidebar-foot-photo" />
        </div>
        <p className="sidebar-foot-motto">{t(locale, "app.sidebarMotto")}</p>
      </div>
    </aside>
  );
}
