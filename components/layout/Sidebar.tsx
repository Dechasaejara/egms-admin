"use client";

import Link from "next/link";
import { NavMenu } from "@/components/layout/NavMenu";
import { ShellToggleButton } from "@/components/layout/ShellToggleButton";
import { AppLogo } from "@/components/ui/AppLogo";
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
  const appName = t(locale, "app.name");

  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      <div className="sidebar-brand">
        <Link
          href="/"
          className="sidebar-brand-home"
          aria-label={appName}
          title={collapsed ? `${product} · ${appName}` : undefined}
        >
          <span className="brand-mark sidebar-brand-mark">
            <AppLogo alt={product} size="sm" />
          </span>
          <div className="sidebar-brand-copy">
            <p className="sidebar-brand-product">{product}</p>
            <p className="sidebar-brand-title">{appName}</p>
          </div>
        </Link>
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
