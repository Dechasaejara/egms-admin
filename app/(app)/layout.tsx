import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { GatewayUnreachableScreen } from "@/components/layout/GatewayUnreachableScreen";
import { getApiBaseUrl } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import { listOrganizations } from "@/lib/api/organizations";
import { readSystemStatus } from "@/lib/api/platform";
import { getLanguages } from "@/lib/api/reference";
import { requireSession } from "@/lib/dal";
import { getSelectedOrganizationId } from "@/lib/session";
import { getLocale } from "@/lib/i18n/server";
import { query } from "@/lib/query";

export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getLocale();
  let user;
  try {
    ({ user } = await requireSession());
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

  const [languages, platform, organizations, selectedOrganizationId] = await Promise.all([
    query((token) => getLanguages(token)),
    readSystemStatus(),
    query((token) => listOrganizations(token)),
    getSelectedOrganizationId(),
  ]);

  return (
    <AppShell
      user={user}
      pathname={pathname}
      locale={locale}
      languages={languages.ok ? languages.data : []}
      organizations={organizations.ok ? organizations.data : []}
      selectedOrganizationId={selectedOrganizationId}
      platform={platform}
    >
      {children}
    </AppShell>
  );
}
