"use client";

import { useState } from "react";
import { SidebarAccount } from "@/components/layout/SidebarAccount";
import { NavMenu } from "@/components/layout/NavMenu";
import { AppLogo } from "@/components/ui/AppLogo";
import { Button } from "@/components/ui/Button";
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
  return (
    <div className="md:hidden">
      <Button
        type="button"
        variant="ghost"
        className="h-11 w-11 px-0"
        aria-expanded={open}
        aria-label={t(locale, "app.menu")}
        onClick={() => setOpen(true)}
      >
        <span className="flex flex-col gap-1.5">
          <span className="block h-0.5 w-5 bg-ink" />
          <span className="block h-0.5 w-5 bg-ink" />
          <span className="block h-0.5 w-5 bg-ink" />
        </span>
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/40"
            aria-label={t(locale, "app.closeMenu")}
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col border-r border-hairline bg-surface shadow-lg">
           
            <div className="sidebar-brand shell-chrome">
              <span className="brand-mark shrink-0">
                <AppLogo alt={t(locale, "app.name")} size="md" />
              </span>
              <div className="sidebar-brand-copy min-w-0">
                <p className="sidebar-brand-product">{t(locale, "app.product")}</p>
                <p className="sidebar-brand-title">{t(locale, "app.name")}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="mobile-nav-close shrink-0"
                onClick={() => setOpen(false)}
                aria-label={t(locale, "app.closeMenu")}
              >
                <span aria-hidden className="mobile-nav-close-icon">
                  ×
                </span>
              </Button>
            </div>
            <div className="sidebar-nav px-3">
              <NavMenu
                pathname={pathname}
                locale={locale}
                user={user}
                onNavigate={() => setOpen(false)}
              />
            </div>
            <SidebarAccount locale={locale} user={user} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
