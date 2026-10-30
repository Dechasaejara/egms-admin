"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOutOfApp } from "@/components/auth/signOut";
import {
  displayName,
  hasAdminSystem,
  initials,
} from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import {
  HeaderChromeButton,
  HeaderChromeMenu,
  HeaderChromePanel,
} from "@/components/layout/HeaderChrome";
import { NavIcon } from "@/components/layout/NavIcon";
import { Button } from "@/components/ui/Button";
import { titleCase } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";

export function HeaderProfileMenu({
  locale,
  user,
}: {
  locale: Locale;
  user: AuthUser;
}) {
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const name = displayName(user);
  const showSettings = hasAdminSystem(user);
  const primaryRole = user.roles?.[0];
  const role =
    typeof primaryRole === "string"
      ? titleCase(primaryRole)
      : titleCase(primaryRole?.name || primaryRole?.code || user.userType);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <HeaderChromeMenu className="header-chrome-menu-profile">
      <div ref={rootRef}>
        <HeaderChromeButton
          label={t(locale, "app.accountMenu")}
          expanded={open}
          aria-controls={panelId}
          className="header-chrome-btn-profile"
          onClick={() => setOpen((current) => !current)}
        >
          <span className="avatar header-chrome-avatar" aria-hidden>
            {initials(user)}
          </span>
          <span className="header-profile-copy">
            <span className="header-profile-name">{name}</span>
            {role && role !== "—" ? (
              <span className="header-profile-role">{role}</span>
            ) : null}
          </span>
        </HeaderChromeButton>

        {open ? (
          <HeaderChromePanel id={panelId} ariaLabel={t(locale, "app.accountMenu")}>
            <div className="header-chrome-profile-head">
              <span className="avatar header-chrome-profile-avatar" aria-hidden>
                {initials(user)}
              </span>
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
                  href={`/users/${user.id}`}
                  className="header-chrome-menu-item"
                  onClick={() => setOpen(false)}
                >
                  <NavIcon name="users" className="header-chrome-menu-icon" />
                  {t(locale, "app.profile")}
                </Link>
              </li>
              {showSettings ? (
                <li>
                  <Link
                    href="/system-config"
                    className="header-chrome-menu-item"
                    onClick={() => setOpen(false)}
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
                    variant="ghost"
                    layout="full"
                    className="header-chrome-menu-item header-chrome-menu-item-danger"
                    loading={signingOut}
                    loadingLabel={t(locale, "common.signOut")}
                    icon={<NavIcon name="signout" className="header-chrome-menu-icon" />}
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
        ) : null}
      </div>
    </HeaderChromeMenu>
  );
}
