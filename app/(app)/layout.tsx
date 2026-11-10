import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ListPageSkeleton } from "@/components/ui/QueryState";
import { GatewayUnreachableScreen } from "@/components/layout/GatewayUnreachableScreen";
import { getApiBaseUrl } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import { loadAppShellData } from "@/lib/app-shell-data";
import { requireAdminPortalSession } from "@/lib/dal";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getLocale();
  let user;
  try {
    ({ user } = await requireAdminPortalSession());
  } catch (error) {
    if (error instanceof ApiError && error.isGatewayError) {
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

  const pathname = (await headers()).get("x-pathname") ?? "/";

  if (
    user.mustChangePassword &&
    user.accountProvider !== "OIDC" &&
    !pathname.startsWith("/login/change-password")
  ) {
    redirect("/login/change-password");
  }

  let shell;
  try {
    shell = await loadAppShellData();
  } catch (error) {
    if (error instanceof ApiError && error.isGatewayError) {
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

  return (
    <AppShell
      user={user}
      pathname={pathname}
      locale={locale}
      languages={shell.languages}
      platform={shell.platform}
    >
      <Suspense fallback={<ListPageSkeleton locale={locale} />}>{children}</Suspense>
    </AppShell>
  );
}
