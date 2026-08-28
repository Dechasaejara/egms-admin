"use client";

import { logoutAction } from "@/lib/actions/auth";
import { displayName, initials } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/api/types";
import { NavIcon } from "@/components/layout/NavIcon";
import { SubmitButton } from "@/components/ui/MutationForm";
import { t, type Locale } from "@/lib/i18n";

export function SidebarAccount({
  locale,
  user,
  collapsed = false,
}: {
  locale: Locale;
  user: AuthUser;
  collapsed?: boolean;
}) {
  const signOut = t(locale, "common.signOut");

  return (
    <div className="mt-auto shrink-0 border-t border-hairline p-2">
      <div
        className={`flex items-center gap-2 ${collapsed ? "justify-center py-2" : "px-2 py-2"}`}
      >
        <span className="avatar shrink-0" aria-hidden>
          {initials(user)}
        </span>
        {collapsed ? (
          <span className="sr-only">{displayName(user)}</span>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">
              {displayName(user)}
            </p>
            <p className="truncate font-mono text-xs text-muted">
              {user.email || user.username}
            </p>
          </div>
        )}
      </div>
      <form action={logoutAction} className="no-print">
        <SubmitButton
          locale={locale}
          className={`btn btn-ghost ${collapsed ? "w-full justify-center px-2" : "w-full justify-start gap-2 px-3"}`}
          label={signOut}
        >
          <NavIcon name="signout" />
          {collapsed ? <span className="sr-only">{signOut}</span> : signOut}
        </SubmitButton>
      </form>
    </div>
  );
}
