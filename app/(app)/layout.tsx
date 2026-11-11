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
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { requireAdminPortalSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";
import { rethrowIfNext } from "@/lib/query";

export const dynamic = "force-dynamic";

/**
 * Page-first dynamic shell (A + B): layout waits on session only;
 * reference/platform chrome + write-freeze stream via Suspense; pages own list data.
 */
export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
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
    if (
      error instanceof ApiError &&
      (error.isGatewayError || error.status >= 500)
    ) {
      return (
        <GatewayUnreachableScreen
          locale={locale}
          apiBaseUrl={getApiBaseUrl()}
          routesMissing={error.isEgmsRoutesMissing}
        />
      );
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
