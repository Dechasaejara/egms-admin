"use client";

/**
 * EGMS admin app chrome — single product header.
 * Desktop: search + login-style selects + icon controls.
 * Compact: icon controls only; search full-width on second row.
 * Toggle sits in the left padding gutter; search/actions share the page content edge.
 */
import type { ReactNode } from "react";
import { Tooltip } from "@dechasaejara/react";
import { Button } from "@/components/ui/Button";
import { NavIcon } from "@/components/layout/NavIcon";
import { t, type Locale } from "@/lib/i18n";

function HeaderAction({
  children,
  slot,
}: {
  children?: ReactNode;
  slot: "notifications" | "locale" | "style" | "theme" | "account";
}) {
  if (!children) return null;
  return (
    <div className={`egms-admin-header-action egms-admin-header-action--${slot}`}>
      {children}
    </div>
  );
}

export function AdminAppHeader({
  locale,
  sidebarExpanded,
  onToggleSidebar,
  search,
  notifications,
  localeSwitcher,
  designStyle,
  theme,
  account,
}: {
  locale: Locale;
  sidebarExpanded: boolean;
  onToggleSidebar: () => void;
  search?: ReactNode;
  notifications?: ReactNode;
  localeSwitcher?: ReactNode;
  designStyle?: ReactNode;
  theme?: ReactNode;
  account?: ReactNode;
}) {
  const toggleLabel = sidebarExpanded
    ? t(locale, "app.closeMenu")
    : t(locale, "app.menu");

  return (
    <header className="egms-admin-header" aria-label={t(locale, "app.name")}>
      <div className="egms-admin-header-inner">
        <div className="egms-admin-header-leading">
          <Tooltip content={toggleLabel} side="bottom">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              iconOnly
              className="egms-admin-header-control"
              aria-label={toggleLabel}
              aria-expanded={sidebarExpanded}
              icon={
                <NavIcon
                  name={sidebarExpanded ? "close" : "menu"}
                  className="egms-admin-header-menu-icon"
                />
              }
              iconPosition="start"
              onClick={onToggleSidebar}
            />
          </Tooltip>
        </div>

        <div className="egms-admin-header-main">
          <div className="egms-admin-header-search">
            {search ?? <span className="egms-admin-header-spacer" aria-hidden />}
          </div>

          <div className="egms-admin-header-actions">
            <HeaderAction slot="notifications">{notifications}</HeaderAction>
            <HeaderAction slot="locale">{localeSwitcher}</HeaderAction>
            <HeaderAction slot="style">{designStyle}</HeaderAction>
            <HeaderAction slot="theme">{theme}</HeaderAction>
            <HeaderAction slot="account">{account}</HeaderAction>
          </div>
        </div>
      </div>
    </header>
  );
}
