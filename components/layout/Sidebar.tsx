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
      className={`hidden h-full shrink-0 border-r border-hairline bg-surface md:flex md:flex-col ${collapsed ? "w-[4.75rem]" : "w-64"
        }`}
    >

      <div className="gov-stripe" />
      <div
        className={`flex items-center gap-2 ${collapsed ? "px-2 py-5" : "px-4 py-5"}`}
      >
        <span className="brand-mark shrink-0" aria-hidden>
          {product.slice(0, 1)}
        </span>
        {collapsed ? (
          <span className="sr-only">{product}</span>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">
              {product}
            </p>
            <p className="truncate text-sm font-semibold text-ink">
              {t(locale, "app.name")}
            </p>
          </div>
        )}
        <button
          type="button"
          className="btn btn-ghost shrink-0 px-2"
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((current) => !current)}
        >
          <NavIcon name={collapsed ? "expand" : "collapse"} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto px-2 pb-4">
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
