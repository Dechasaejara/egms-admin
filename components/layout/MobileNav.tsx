"use client";

import { useEffect, useState } from "react";
import { ShellToggleButton } from "@/components/layout/ShellToggleButton";
import { NavMenu } from "@/components/layout/NavMenu";
import { AppLogo } from "@/components/ui/AppLogo";
import type { AuthUser } from "@/lib/api/types";
import { t, type Locale } from "@/lib/i18n";

export function MobileNav({
  pathname,
  locale,
  user,
}: {
  pathname: string;
  locale: Locale;
  user: AuthUser;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <ShellToggleButton
        kind="menu"
        label={t(locale, "app.menu")}
        expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="shell-toggle-mobile"
      />
      {open ? (
        <div className="mobile-nav-overlay">
          <button
            type="button"
            className="mobile-nav-backdrop"
            aria-label={t(locale, "app.closeMenu")}
            onClick={() => setOpen(false)}
          />
          <div
            className="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t(locale, "app.menu")}
          >
            <div className="mobile-nav-drawer-head">
              <div className="mobile-nav-drawer-brand">
                <span className="brand-mark">
                  <AppLogo alt={t(locale, "app.name")} size="md" />
                </span>
                <div className="sidebar-brand-copy">
                  <p className="sidebar-brand-product">{t(locale, "app.product")}</p>
                  <p className="sidebar-brand-title">{t(locale, "app.name")}</p>
                </div>
              </div>
              <ShellToggleButton
                kind="close"
                label={t(locale, "app.closeMenu")}
                expanded={open}
                onClick={() => setOpen(false)}
                className="shell-toggle-drawer"
              />
            </div>
            <div className="mobile-nav-drawer-nav">
              <NavMenu
                pathname={pathname}
                locale={locale}
                user={user}
                onNavigate={() => setOpen(false)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
