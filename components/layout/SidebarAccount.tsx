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
    <div className="sidebar-footer">
      <div className="sidebar-account">
        <span className="avatar shrink-0" aria-hidden>
          {initials(user)}
        </span>
        {collapsed ? (
          <span className="sr-only">{displayName(user)}</span>
        ) : (
          <div className="min-w-0 flex-1">
            <p className="sidebar-account-name">{displayName(user)}</p>
            <p className="sidebar-account-meta">{user.email || user.username}</p>
          </div>
        )}
      </div>
      <form action={logoutAction} className="no-print">
        <SubmitButton
          locale={locale}
          variant="ghost"
          layout="inline"
          className="sidebar-signout"
          label={signOut}
        >
          <NavIcon name="signout" className="h-[1.125rem] w-[1.125rem]" />
          {collapsed ? <span className="sr-only">{signOut}</span> : signOut}
        </SubmitButton>
      </form>
    </div>
  );
}
