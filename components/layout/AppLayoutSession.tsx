import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { GatewayUnreachableScreen } from "@/components/layout/GatewayUnreachableScreen";
import {
  PlatformBanner,
  PlatformModeStatePatch,
} from "@/components/platform/PlatformMode";
import { getApiBaseUrl } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import { loadAppShellData } from "@/lib/app-shell-data";
import { isSignInCheckConflict } from "@/lib/auth/sign-in-check-conflict";
import { isSessionRenewTransient } from "@/lib/auth/session-renew-error";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { requireAdminPortalSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { rethrowIfNext } from "@/lib/query";

/** Session + shell chrome — one shell fetch, parallel with session. */
export async function AppLayoutSession({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  let user;
  let pathname: string;
  let languages;
  let platform;
  try {
    const [session, resolvedPathname] = await Promise.all([
      requireAdminPortalSession(),
      headers().then((store) => store.get("x-pathname") ?? "/"),
    ]);
    ({ user } = session);
    pathname = resolvedPathname;
    const shell = await loadAppShellData();
    languages = shell.languages;
    platform = shell.platform;
  } catch (error) {
    rethrowIfNext(error);
    if (error instanceof ApiError) {
      const conflict = isSignInCheckConflict(error);
      if (
        conflict ||
        error.isGatewayError ||
        error.isRateLimited ||
        isSessionRenewTransient(error) ||
        error.status >= 500
      ) {
        return (
          <GatewayUnreachableScreen
            locale={locale}
            apiBaseUrl={getApiBaseUrl()}
            routesMissing={error.isEgmsRoutesMissing}
            signInCheckConflict={conflict}
            variant="app"
          />
        );
      }
    }
    throw error;
  }

  if (
    user.mustChangePassword &&
    user.accountProvider !== "OIDC" &&
    !pathname.startsWith("/login/change-password")
  ) {
    redirect("/login/change-password");
  }

  return (
    <AppShell
      user={serializeAuthUser(user)}
      pathname={pathname}
      locale={locale}
      languages={languages}
      platform={platform}
      localeSwitcher={
        <LocaleSwitcher locale={locale} languages={languages} />
      }
      platformBanner={<PlatformBanner locale={locale} status={platform} />}
      platformModeSync={
        <PlatformModeStatePatch
          restrictsWrites={Boolean(platform?.restrictsWrites)}
        />
      }
    >
      {children}
    </AppShell>
  );
}
