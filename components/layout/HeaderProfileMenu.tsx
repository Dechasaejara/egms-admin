"use client";

import Link from "next/link";
import { Avatar, Button } from "@dechasaejara/react";
import { useState } from "react";
import { signOutOfApp } from "@/components/auth/signOut";
import {
  displayName,
  hasAdminSystem,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import {
  closeHeaderDropdown,
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { NavIcon } from "@/components/layout/NavIcon";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function HeaderProfileMenu({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  const [signingOut, setSigningOut] = useState(false);
  const name = displayName(user);
  const showSettings = hasAdminSystem(user);
  const primaryRole = user.roles?.[0];
  const role =
    typeof primaryRole === "string"
      ? titleCase(primaryRole)
      : titleCase(primaryRole?.name || primaryRole?.code || user.userType);

  return (
    <HeaderChromeMenu className="header-chrome-menu-profile">
      <HeaderChromeButton label={t(locale, "app.accountMenu")} profile>
        <Avatar name={name} size="sm" decorative className="header-chrome-avatar" />
        <span className="header-profile-copy" aria-hidden>
          <span className="header-profile-name">{name}</span>
          {role && role !== "—" ? (
            <span className="header-profile-role">{role}</span>
          ) : null}
        </span>
        <NavIcon name="chevronDown" className="header-chrome-chevron" />
        <span className="sr-only">
          {name}
          {role && role !== "—" ? ` · ${role}` : ""}
        </span>
      </HeaderChromeButton>

      <HeaderChromePanel ariaLabel={t(locale, "app.accountMenu")}>
        <div className="header-chrome-profile-head">
          <Avatar
            name={name}
            size="md"
            decorative
            className="header-chrome-profile-avatar"
          />
          <div className="min-w-0">
            <p className="header-chrome-profile-name">{name}</p>
            <p className="header-chrome-profile-meta">
              {user.email || user.username}
            </p>
          </div>
        </div>
        <ul className="header-chrome-menu-list">
          <li>
            <Link
              href="/account"
              className="header-chrome-menu-item"
              onClick={() => closeHeaderDropdown()}
            >
              <NavIcon name="users" className="header-chrome-menu-icon" />
              {t(locale, "account.menu")}
            </Link>
          </li>
          <li>
            <Link
              href="/account#appearance"
              className="header-chrome-menu-item"
              onClick={() => closeHeaderDropdown()}
            >
              <NavIcon name="theme" className="header-chrome-menu-icon" />
              {t(locale, "common.theme.designStyle")}
            </Link>
          </li>
          {showSettings ? (
            <li>
              <Link
                href="/system-config"
                className="header-chrome-menu-item"
                onClick={() => closeHeaderDropdown()}
              >
                <NavIcon name="settings" className="header-chrome-menu-icon" />
                {t(locale, "app.settings")}
              </Link>
            </li>
          ) : null}
          <li className="header-chrome-menu-divider" aria-hidden />
          <li>
            <div className="header-chrome-signout-form">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                fullWidth
                loading={signingOut}
                loadingText={t(locale, "common.signOut")}
                leadingIcon={<NavIcon name="signout" className="header-chrome-menu-icon" />}
                className="header-chrome-menu-item header-chrome-menu-item-danger"
                onClick={() => {
                  setSigningOut(true);
                  void signOutOfApp();
                }}
              >
                {t(locale, "common.signOut")}
              </Button>
            </div>
          </li>
        </ul>
      </HeaderChromePanel>
    </HeaderChromeMenu>
  );
}