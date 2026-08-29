"use client";

import { useState } from "react";
import { SidebarAccount } from "@/components/layout/SidebarAccount";
import { NavIcon } from "@/components/layout/NavIcon";
import { NavMenu } from "@/components/layout/NavMenu";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function Sidebar({
  pathname,
  locale,
  user,
}: {
  pathname: string;
  locale: Locale;
  user: AuthUser;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const toggleLabel = t(
    locale,
    collapsed ? "app.expandSidebar" : "app.collapseSidebar",
  );
  const product = t(locale, "app.product");

  return (
    <aside
      className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}
    >
      <div className="gov-stripe" />
      <div className="sidebar-brand">
        <span className="brand-mark shrink-0" aria-hidden>
          {product.slice(0, 1)}
        </span>
        {collapsed ? (
          <span className="sr-only">{product}</span>
        ) : (
          <div className="sidebar-brand-copy">
            <p className="sidebar-brand-product">{product}</p>
            <p className="sidebar-brand-title">{t(locale, "app.name")}</p>
          </div>
        )}
        <button
          type="button"
          className="btn btn-ghost sidebar-collapse-btn shrink-0"
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((current) => !current)}
        >
          <NavIcon name={collapsed ? "expand" : "collapse"} />
        </button>
      </div>

      <div className="sidebar-nav">
        <NavMenu
          pathname={pathname}
          locale={locale}
          user={user}
          collapsed={collapsed}
          onRequestExpand={() => setCollapsed(false)}
        />
      </div>

      <SidebarAccount locale={locale} user={user} collapsed={collapsed} />
    </aside>
  );
}
