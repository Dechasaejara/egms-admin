import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import {
  ShellLocaleSwitcher,
  ShellPlatformBanner,
  ShellPlatformModeNotifier,
} from "@/components/layout/AppShellReference";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { GatewayUnreachableScreen } from "@/components/layout/GatewayUnreachableScreen";
import { getApiBaseUrl } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import { isSignInCheckConflict } from "@/lib/auth/sign-in-check-conflict";
import { isSessionRenewTransient } from "@/lib/auth/session-renew-error";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { requireAdminPortalSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { rethrowIfNext } from "@/lib/query";

/** Session + shell — streamed inside layout Suspense so post-login navigation shows skeletons, not a blank document. */
export async function AppLayoutSession({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  let user;
  let pathname: string;
  try {
    const [session, resolvedPathname] = await Promise.all([
      requireAdminPortalSession(),
      headers().then((store) => store.get("x-pathname") ?? "/"),
    ]);
    ({ user } = session);
    pathname = resolvedPathname;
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
      languages={[]}
      platform={null}
      localeSwitcher={
        <Suspense fallback={<LocaleSwitcher locale={locale} languages={[]} />}>
          <ShellLocaleSwitcher locale={locale} />
        </Suspense>
      }
      platformBanner={
        <Suspense fallback={null}>
          <ShellPlatformBanner locale={locale} />
        </Suspense>
      }
      platformModeSync={
        <Suspense fallback={null}>
          <ShellPlatformModeNotifier />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}