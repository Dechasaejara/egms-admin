import type { ReactNode } from "react";
import type { AuthUser, Organization } from "@/lib/api/types";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { OrgSwitcher } from "@/components/layout/OrgSwitcher";
import { Sidebar } from "@/components/layout/Sidebar";
import { t, type Locale } from "@/lib/i18n";

export function AppShell({
  user,
  pathname,
  locale,
  organization,
  organizations,
  allSelected,
  children,
}: {
  user: AuthUser;
  pathname: string;
  locale: Locale;
  organization: Organization | null;
  organizations: Organization[];
  allSelected: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh min-h-0 bg-canvas">
      <Sidebar pathname={pathname} locale={locale} user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-hairline bg-surface">
          <div className="gov-stripe" />
          <div className="flex items-end gap-2 px-4 py-2.5 md:gap-3 md:px-8">
            <MobileNav pathname={pathname} locale={locale} user={user} />
            <div className="min-w-0 flex-1">
              
            </div>
            <div className="flex min-w-0 shrink-0 items-center gap-2">
              <OrgSwitcher
                locale={locale}
                organization={organization}
                organizations={organizations}
                allSelected={allSelected}
              />
              <LocaleSwitcher locale={locale} />
            </div>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
