"use client";

import { useState } from "react";
import { SidebarAccount } from "@/components/layout/SidebarAccount";
import { NavMenu } from "@/components/layout/NavMenu";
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
      <button
        type="button"
        className="btn btn-ghost h-11 w-11 px-0"
        aria-expanded={open}
        aria-label={t(locale, "app.menu")}
        onClick={() => setOpen(true)}
      >
        <span className="flex flex-col gap-1.5">
          <span className="block h-0.5 w-5 bg-ink" />
          <span className="block h-0.5 w-5 bg-ink" />
          <span className="block h-0.5 w-5 bg-ink" />
        </span>
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/40"
            aria-label={t(locale, "app.closeMenu")}
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-surface shadow-lg">
            <div className="gov-stripe" />
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="brand-mark" aria-hidden>
                  {t(locale, "app.product").slice(0, 1)}
                </span>
                <p className="truncate font-semibold text-ink">
                  {t(locale, "app.name")}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost h-11"
                onClick={() => setOpen(false)}
              >
                {t(locale, "app.closeMenu")}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 pb-4">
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
