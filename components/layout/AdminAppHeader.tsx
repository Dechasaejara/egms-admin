"use client";

/**
 * EGMS admin app chrome — not a design-system export.
 * Composes Mehbub UI primitives (Button, Tooltip, Input/search, Switch,
 * Avatar, DropdownMenu) into the product header.
 */
import type { ReactNode } from "react";
import { Button, Tooltip } from "@dechasaejara/react";
import { NavIcon } from "@/components/layout/NavIcon";
import { t, type Locale } from "@/lib/i18n";

export function AdminAppHeader({
  locale,
  sidebarExpanded,
  onToggleSidebar,
  search,
  notifications,
  localeSwitcher,
  theme,
  account,
}: {
  locale: Locale;
  sidebarExpanded: boolean;
  onToggleSidebar: () => void;
  search?: ReactNode;
  notifications?: ReactNode;
  localeSwitcher?: ReactNode;
  theme?: ReactNode;
  account?: ReactNode;
}) {
  const hasTools = Boolean(notifications || localeSwitcher);

  return (
    <header className="egms-admin-header" aria-label={t(locale, "app.name")}>
      <div className="egms-admin-header-inner">
        <div className="egms-admin-header-start">
          <Tooltip content={t(locale, "app.collapseSidebar")} side="bottom">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              iconOnly
              className="egms-admin-header-menu"
              aria-label={t(locale, "app.collapseSidebar")}
              aria-expanded={sidebarExpanded}
              leadingIcon={
                <NavIcon name="collapse" className="egms-admin-header-menu-icon" />
              }
              onClick={onToggleSidebar}
            />
          </Tooltip>

          {search ? (
            <div className="egms-admin-header-search">{search}</div>
          ) : (
            <div className="egms-admin-header-spacer" aria-hidden />
          )}
        </div>

        <div className="egms-admin-header-end">
          {hasTools ? (
            <div className="egms-admin-header-tools">
              {notifications}
              {localeSwitcher}
            </div>
          ) : null}

          {theme ? <div className="egms-admin-header-theme">{theme}</div> : null}

          {account ? (
            <div className="egms-admin-header-account">{account}</div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
