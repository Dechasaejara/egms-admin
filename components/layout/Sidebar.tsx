"use client";

import { NavMenu } from "@/components/layout/NavMenu";
import { ShellToggleButton } from "@/components/layout/ShellToggleButton";
import type { AuthUser } from "@/lib/api/types";
import { type Locale } from "@/lib/i18n";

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
  return (
    <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>
      <div className="sidebar-rail-head">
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
    </aside>
  );
}
